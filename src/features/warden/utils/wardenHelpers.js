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

export function statusBadgeVariant(status) {
  const s = String(status || '').trim().toLowerCase();
  if (
    s === 'active' ||
    s === 'allocated' ||
    s === 'approved' ||
    s === 'present' ||
    s === 'available' ||
    s === 'paid' ||
    s === 'completed' ||
    s === 'open'
  ) {
    return 'success';
  }
  if (
    s === 'rejected' ||
    s === 'absent' ||
    s === 'cancelled' ||
    s === 'vacated' ||
    s === 'closed' ||
    s === 'maintenance'
  ) {
    return 'danger';
  }
  if (s === 'late' || s === 'occupied' || s === 'under review' || s === 'outpass') {
    return 'info';
  }
  return 'warning';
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

export function formatCurrencyInr(val) {
  const num = Number(val || 0);
  if (Number.isNaN(num)) return 'Rs 0';
  return `Rs ${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function todayIsoDate() {
  return new Date().toISOString().split('T')[0];
}
