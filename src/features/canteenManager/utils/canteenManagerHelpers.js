export const FOOD_TYPES = ['Veg', 'Non-veg', 'Egg'];

export const ORDER_STATUS_FLOW = [
  'Placed',
  'Accepted',
  'Preparing',
  'Ready for Pickup',
  'Completed',
];

export const ORDER_FILTERS = [
  'ALL',
  'Placed',
  'Accepted',
  'Preparing',
  'Ready for Pickup',
  'Completed',
  'Cancelled',
  'Refunded',
];

export const REPORT_OPTIONS = [
  { id: 'sales_summary', label: 'Consolidated Sales', category: 'Financial' },
  { id: 'item_wise', label: 'Item-Wise Sales', category: 'Operational' },
  { id: 'category_wise', label: 'Category Performance', category: 'Operational' },
  { id: 'outlet_wise', label: 'Outlet Comparison', category: 'Financial' },
  { id: 'tax_gst', label: 'Tax & GST Summary', category: 'Compliance' },
  { id: 'refund_cancellation', label: 'Cancellations & Refunds', category: 'Financial' },
  { id: 'wastage_report', label: 'Kitchen Wastage', category: 'Inventory' },
  { id: 'slot_utilization', label: 'Slot Utilization', category: 'Operational' },
];

export const INVENTORY_UNITS = ['kg', 'g', 'L', 'ml', 'pcs', 'pkt', 'box', 'bottle'];

export const INVENTORY_CATEGORIES = [
  'Groceries',
  'Vegetables',
  'Dairy',
  'Spices',
  'Beverages',
  'Packaging',
  'Frozen',
  'Other',
];

export function formatCurrencyInr(val) {
  const num = Number(val || 0);
  if (Number.isNaN(num)) return 'Rs 0.00';
  return `Rs ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTimeShort(raw) {
  if (!raw) return '--';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(raw) {
  if (!raw) return '--';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function todayIsoDate() {
  return new Date().toISOString().split('T')[0];
}

export function badgeVariantForStatus(status) {
  const s = String(status || '').trim().toLowerCase();
  if (
    s === 'active' ||
    s === 'completed' ||
    s === 'approved' ||
    s === 'resolved' ||
    s === 'paid' ||
    s === 'in stock' ||
    s === 'fulfilled' ||
    s === 'received' ||
    s === 'published' ||
    s === 'present'
  ) {
    return 'success';
  }
  if (
    s === 'cancelled' ||
    s === 'rejected' ||
    s === 'refunded' ||
    s === 'inactive' ||
    s === 'soldout' ||
    s === 'out of stock' ||
    s === 'absent' ||
    s === 'wastage' ||
    s === 'frozen'
  ) {
    return 'danger';
  }
  if (
    s === 'accepted' ||
    s === 'preparing' ||
    s === 'ready for pickup' ||
    s === 'ready' ||
    s === 'open' ||
    s === 'late'
  ) {
    return 'info';
  }
  return 'warning';
}

export function readVal(row, ...keys) {
  if (!row || typeof row !== 'object') return '--';
  for (const key of keys) {
    const val = row[key];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return val;
    }
  }
  return '--';
}
