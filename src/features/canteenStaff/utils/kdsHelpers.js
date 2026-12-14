export {
  formatCurrencyInr,
  formatDateTimeShort,
  formatDateShort,
  todayIsoDate,
  badgeVariantForStatus,
  readVal,
} from '../../canteenManager/utils/canteenManagerHelpers';

export { isSameIstDate, getCustomerDisplayName, getOrderItemsCount } from '../../canteenCashier/utils/cashierHelpers';

export const KDS_INVENTORY_CATEGORIES = [
  'Vegetables',
  'Groceries',
  'Dairy',
  'Spices',
  'Beverages',
  'Grains',
  'Fruits',
  'Oils',
  'Bakery',
  'Packaging',
  'General Kitchen Supplies',
];

export const KDS_UNITS = ['kg', 'g', 'L', 'ml', 'pcs', 'pkt', 'box', 'bottle'];

export function parseUtcDate(raw) {
  if (!raw) return null;
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;
  const s = String(raw).trim();
  if (!s) return null;
  // .NET backend DateTime values without timezone offset represent UTC
  const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(s);
  const iso = /^\d{4}-\d{2}-\d{2}T/.test(s) && !hasTz ? `${s}Z` : s;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDurationHMS(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isWithinDaysIst(rawDate, days = 7) {
  if (!rawDate) return false;
  const d = parseUtcDate(rawDate);
  if (!d) return false;
  const diffMs = Date.now() - d.getTime();
  return diffMs >= 0 && diffMs <= days * 24 * 60 * 60 * 1000;
}

export const isStatusPlaced = (s) => {
  const v = String(s || '').trim().toLowerCase();
  return v === 'placed' || v === 'new';
};

export const isStatusAccepted = (s) =>
  String(s || '').trim().toLowerCase() === 'accepted';

export const isStatusPreparing = (s) => {
  const v = String(s || '').trim().toLowerCase();
  return v === 'preparing' || v === 'cooking' || v === 'in_progress';
};

export const isStatusReady = (s) => {
  const v = String(s || '').trim().toLowerCase();
  return v === 'ready for pickup' || v === 'ready_for_pickup' || v === 'ready';
};

export const isStatusCompleted = (s) => {
  const v = String(s || '').trim().toLowerCase();
  return v === 'completed' || v === 'collected';
};

export const isStatusCancelled = (s) => {
  const v = String(s || '').trim().toLowerCase();
  return v === 'cancelled' || v === 'canceled' || v === 'rejected' || v === 'refunded';
};

/**
 * Kitchen & Counter Staff ONLY see orders that Cashier has Approved/Accepted
 * (or already moved to Preparing / Ready / Collected / post-acceptance Cancelled).
 */
export function isOrderApprovedForStaff(order) {
  if (!order || typeof order !== 'object') return false;
  if (isStatusPlaced(order.status)) return false;

  if (isStatusCancelled(order.status)) {
    if (
      order.acceptedAt ||
      order.preparingAt ||
      order.prepStartedAt ||
      order.readyAt ||
      order.collectedAt
    ) {
      return true;
    }
    const timeline = Array.isArray(order.timeline) ? order.timeline : [];
    return timeline.some((t) => {
      const st = String(t?.status || '').trim().toLowerCase();
      return (
        st === 'accepted' ||
        st === 'approved' ||
        st === 'preparing' ||
        st === 'cooking' ||
        st === 'in_progress' ||
        st === 'ready for pickup' ||
        st === 'ready_for_pickup' ||
        st === 'ready' ||
        st === 'collected' ||
        st === 'completed'
      );
    });
  }

  return (
    isStatusAccepted(order.status) ||
    isStatusPreparing(order.status) ||
    isStatusReady(order.status) ||
    isStatusCompleted(order.status)
  );
}

export function extractPrepTimestamps(order) {
  let prepStartedAt =
    order?.prepStartedAt || order?.preparationStartedAt || order?.preparingAt || null;
  let prepCompletedAt =
    order?.prepCompletedAt || order?.readyAt || null;

  const timeline = Array.isArray(order?.timeline) ? order.timeline : [];
  for (const t of timeline) {
    const note = String(t?.note || '');
    const st = String(t?.status || '').toLowerCase();
    const mStart = note.match(/PREP_STARTED:([^\s;]+)/);
    if (!prepStartedAt && mStart?.[1]) prepStartedAt = mStart[1];
    if (!prepStartedAt && isStatusPreparing(st) && (t.fullTimestamp || t.createdAt)) {
      prepStartedAt = t.fullTimestamp || t.createdAt;
    }
    const mEnd = note.match(/end=([^\s;]+)/);
    if (!prepCompletedAt && mEnd?.[1]) prepCompletedAt = mEnd[1];
    if (!prepCompletedAt && isStatusReady(st) && (t.fullTimestamp || t.createdAt)) {
      prepCompletedAt = t.fullTimestamp || t.createdAt;
    }
  }

  if (!prepStartedAt && isStatusPreparing(order?.status)) {
    prepStartedAt = order?.updatedAt || order?.acceptedAt || order?.orderDate || order?.createdAt;
  }
  return { prepStartedAt, prepCompletedAt };
}

export function getExpectedSlaMinutes(order, itemPrepTimeMap) {
  const items = Array.isArray(order?.items) ? order.items : [];
  let maxMins = 0;
  items.forEach((it) => {
    const direct = Number(
      it.preparationTimeMinutes ?? it.prepTimeMinutes ?? it.prepTime ?? 0
    );
    const byId = itemPrepTimeMap?.byMenuItemId?.[String(it.menuItemId ?? it.id)] || 0;
    const byName =
      itemPrepTimeMap?.byItemName?.[String(it.name || it.itemName || '').trim().toLowerCase()] || 0;
    const mins = direct || byId || byName || 0;
    if (mins > maxMins) maxMins = mins;
  });
  return maxMins > 0 ? maxMins : 15;
}
