export {
  formatCurrencyInr,
  formatDateTimeShort,
  formatDateShort,
  todayIsoDate,
  badgeVariantForStatus,
  readVal,
} from '../../canteenManager/utils/canteenManagerHelpers';

export const ERP_MODULES_LIST = [
  'Academic',
  'Hostel',
  'Exams',
  'Transport',
  'Fees',
  'Payroll',
  'Inventory',
  'Canteen',
];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Delhi',
];

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

export function isValidIndianMobile(phone) {
  return /^[6-9]\d{9}$/.test(String(phone || '').replace(/[\s+-]/g, '').slice(-10));
}

export function calculateDaysRemaining(dateStr) {
  if (!dateStr || dateStr === '-' || dateStr === '—') return null;
  const target = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function parseActivityMessage(rawMessage, actionType, plans = []) {
  if (!rawMessage && !actionType) return 'Platform Event';
  let text = String(rawMessage || actionType || '').trim();

  if (text.startsWith('{') && (text.endsWith('}') || text.includes('"summary"'))) {
    try {
      const parsed = JSON.parse(text);
      text =
        parsed.summary ||
        parsed.message ||
        parsed.action ||
        parsed.title ||
        (Array.isArray(parsed.changes)
          ? `Updated configuration (${parsed.changes.length} change${parsed.changes.length > 1 ? 's' : ''})`
          : text);
    } catch {
      const m = text.match(/"summary"\s*:\s*"([^"]+)"/);
      if (m?.[1]) text = m[1];
    }
  }

  const req = text.match(/\b(GET|POST|PUT|PATCH|DELETE)\s+(?:https?:\/\/[^\s/]+)?(\/api\/[^\s]+)/i);
  if (req) {
    const [, method, path] = req;
    const label = /colleges/i.test(path)
      ? 'Colleges'
      : /subscriptions|renew/i.test(path)
        ? 'Subscriptions'
        : /plans/i.test(path)
          ? 'Plans'
          : /payments|invoices/i.test(path)
            ? 'Billing'
            : /landing-page/i.test(path)
              ? 'Landing Config'
              : /settings/i.test(path)
                ? 'Platform Settings'
                : 'Platform API';
    text = `${label} (${method.toUpperCase()}) recorded`;
  }

  const planMatch = text.match(/Plan changed to (\d+)/i);
  if (planMatch && plans.length > 0) {
    const matched = plans.find((p) => String(p.planId || p.id) === planMatch[1]);
    if (matched) text = `Subscription plan changed to ${matched.name}`;
  }
  return text;
}

export function redactSensitiveFields(value) {
  if (Array.isArray(value)) return value.map(redactSensitiveFields);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k]) => !/password|token|secret|credential|authorization/i.test(k))
        .map(([k, v]) => [k, redactSensitiveFields(v)])
    );
  }
  return value;
}
