export const DEPARTMENTS = [
  'Computer Science',
  'Physics',
  'Chemistry',
  'Administration',
  'Library',
  'Sports',
  'Maintenance',
  'Academic Office',
];

export const UNITS = [
  'Pieces',
  'Nos',
  'Boxes',
  'Packs',
  'Sets',
  'Bottles',
  'Litres',
  'Kilograms',
  'Grams',
  'Metres',
  'Rolls',
  'Reams',
  'Pairs',
  'Units',
];

export const ITEM_TYPES = ['Asset', 'Consumable', 'Returnable'];

export const ISSUE_TYPES = [
  'Academic Department',
  'Administration',
  'Faculty / Staff',
  'Student',
  'Laboratory',
  'Library',
  'Maintenance',
  'Other',
];

export const CONDITIONS = ['New', 'Good', 'Used', 'Damaged'];

export const REPORT_TYPES = [
  'Stock Summary',
  'Stock Movement Report',
  'Low Stock Report',
  'Department-wise Issue Report',
  'Supplier Purchase Report',
  'Category-wise Inventory Value',
  'Expiry / Warranty Report',
  'Returnable Items Report',
];

export function formatCurrencyInr(val) {
  const num = Number(val || 0);
  if (Number.isNaN(num)) return 'Rs 0.00';
  return `Rs ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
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

export function getStockStatus(item) {
  const qty = Number(item?.quantity ?? 0);
  const min = Number(item?.minStock ?? 0);
  if (qty <= 0) return 'Out of Stock';
  if (qty < min) return 'Low Stock';
  return 'In Stock';
}

export function getItemStockValue(item) {
  return Number(item?.quantity ?? 0) * Number(item?.unitCost ?? 0);
}

export function inventoryBadgeVariant(status) {
  const s = String(status || '').trim().toLowerCase();
  if (
    s === 'active' ||
    s === 'in stock' ||
    s === 'approved' ||
    s === 'received' ||
    s === 'completed' ||
    s === 'returned' ||
    s === 'posted' ||
    s === 'paid'
  ) {
    return 'success';
  }
  if (
    s === 'out of stock' ||
    s === 'inactive' ||
    s === 'rejected' ||
    s === 'cancelled' ||
    s === 'reversed'
  ) {
    return 'danger';
  }
  if (s === 'pending' || s === 'low stock' || s === 'awaiting return') {
    return 'warning';
  }
  return 'info';
}

export function canReverseMovement(movement, allMovements = []) {
  if (!movement) return false;
  const st = String(movement.status || 'Posted').toLowerCase();
  if (st !== 'posted') return false;
  if (movement.correctionOf || movement.returnOf) return false;
  return !allMovements.some(
    (m) =>
      String(m.correctionOf || '') === String(movement.id) ||
      String(m.returnOf || '') === String(movement.id)
  );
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
