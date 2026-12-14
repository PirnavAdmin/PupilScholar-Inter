export {
  FOOD_TYPES,
  ORDER_STATUS_FLOW,
  ORDER_FILTERS,
  REPORT_OPTIONS,
  formatCurrencyInr,
  formatDateTimeShort,
  formatDateShort,
  todayIsoDate,
  badgeVariantForStatus,
  readVal,
} from '../../canteenManager/utils/canteenManagerHelpers';

export const ACTIVE_QUEUE_STATUSES = [
  'placed',
  'accepted',
  'preparing',
  'ready for pickup',
  'ready',
];

export const ACTIVE_QUEUE_SET = new Set(ACTIVE_QUEUE_STATUSES);

export const CASHIER_REPORT_OPTIONS = [
  { id: 'sales_summary', label: 'Sales Summary' },
  { id: 'item_wise', label: 'Item-Wise' },
  { id: 'category_wise', label: 'Category-Wise' },
  { id: 'tax_gst', label: 'Tax & GST' },
  { id: 'refund_cancellation', label: 'Refunds & Cancels' },
  { id: 'wastage_report', label: 'Wastage' },
  { id: 'slot_utilization', label: 'Slot Utilization' },
];

export function isSameIstDate(rawDate, referenceDate = new Date()) {
  if (!rawDate) return false;
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return false;
  const fmt = (dt) =>
    dt.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  return fmt(d) === fmt(referenceDate);
}

export function getCustomerDisplayName(order) {
  if (!order) return 'Customer';
  const raw =
    (typeof order.customer === 'object'
      ? order.customer?.name || order.customer?.fullName
      : order.customer) ||
    order.customerName ||
    '';
  const trimmed = String(raw).trim();
  if (
    !trimmed ||
    /^(walk-?in(\s+customer)?|counter|cashier|pos|guest)$/i.test(trimmed) ||
    /^(pos|cashier|counter)$/i.test(String(order.orderSource || order.source || '').trim())
  ) {
    return 'Walk-in / Counter';
  }
  return trimmed;
}

export function getOrderItemsCount(order) {
  if (!order) return 0;
  if (order.itemCount !== undefined && order.itemCount !== null) {
    return Number(order.itemCount) || 0;
  }
  if (Array.isArray(order.items)) {
    return order.items.reduce((sum, item) => sum + (Number(item.quantity ?? item.qty ?? 1) || 1), 0);
  }
  return 0;
}

export function computePaymentBreakdown(orders = []) {
  let cash = 0;
  let upi = 0;
  let cardWallet = 0;
  let other = 0;

  orders.forEach((order) => {
    const statusLower = String(order.status || '').trim().toLowerCase();
    if (statusLower === 'cancelled' || statusLower === 'refunded') return;
    const amt = Number(order.totalAmount ?? order.total ?? order.amount ?? 0) || 0;
    const method = String(
      order.payment?.method || order.paymentMethod || 'Cash'
    ).toLowerCase();

    if (method.includes('cash')) {
      cash += amt;
    } else if (method.includes('upi') || method.includes('qr')) {
      upi += amt;
    } else if (method.includes('card') || method.includes('wallet')) {
      cardWallet += amt;
    } else {
      other += amt;
    }
  });

  const totalSales = cash + upi + cardWallet + other;
  const pct = (val) => (totalSales > 0 ? Math.round((val / totalSales) * 100) : 0);

  return {
    cash,
    upi,
    cardWallet,
    other,
    totalSales,
    cashPct: pct(cash),
    upiPct: pct(upi),
    cardPct: pct(cardWallet),
    otherPct: pct(other),
  };
}
