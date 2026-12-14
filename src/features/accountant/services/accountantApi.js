import apiClient, { unwrapApiData } from '../../../services/api';
import { storage } from '../../../services/storage';

async function get(path, params) {
  const user = await storage.getUser();
  const context = {
    campusId: user?.campusId ?? user?.CampusId,
    boardId: user?.boardId ?? user?.BoardId,
    academicYearId: user?.academicYearId ?? user?.AcademicYearId,
  };
  try {
    const response = await apiClient.get(path, { params: { ...Object.fromEntries(Object.entries(context).filter(([, value]) => value != null)), ...params } });
    return unwrapApiData(response.data);
  } catch (error) {
    const status = error.response?.status ? `HTTP ${error.response.status}` : 'No response from server';
    const message = error.response?.data?.message || error.response?.data?.Message || error.message || 'Request failed';
    throw new Error(`GET /api/${path} (${status}): ${message}`);
  }
}

async function readSections(sections) {
  const results = await Promise.allSettled(sections.map(([, request]) => request()));
  const data = {};
  const errors = {};
  results.forEach((result, index) => {
    const key = sections[index][0];
    if (result.status === 'fulfilled') data[key] = result.value;
    else errors[key] = result.reason?.response?.data?.message || result.reason?.message || 'Request failed';
  });
  if (Object.keys(data).length === 0) throw new Error(Object.entries(errors).map(([key, message]) => `${key}: ${message}`).join('\n'));
  return { ...data, errors };
}

// Read endpoints match the existing CMS Accountant portal contracts.
export const accountantApi = {
  dashboard: () => readSections([
    ['dashboard', () => get('v1/fees/dashboard')], ['collection', () => get('v1/fees/collection')],
    ['due', () => get('v1/fees/due')], ['payroll', () => get('v1/Payroll/summary')],
  ]),
  feeTypes: () => get('v1/fees/types'),
  feeStructures: () => get('v1/fees/structures'),
  feeCollection: () => get('v1/fees/collection'),
  feeLedger: () => get('v1/fees/ledger'),
  feeDue: () => get('v1/fees/due'),
  feeManagement: () => readSections([
    ['types', () => get('v1/fees/types')], ['structures', () => get('v1/fees/structures')],
    ['collection', () => get('v1/fees/collection')], ['due', () => get('v1/fees/due')], ['ledger', () => get('v1/fees/ledger')],
  ]),
  payments: () => get('v1/fees/payments'),
  payroll: (params = {}, view = 'staff') => readSections(view === 'me'
    ? [['summary', () => get('v1/Payroll/my-summary', { month: params.month, year: params.year })], ['payslips', () => get('v1/Payroll/my-payslips', { payrollMonth: params.payrollMonth, payrollYear: params.payrollYear })]]
    : [['summary', () => get('v1/Payroll/summary', params)], ['payslips', () => get('v1/Payroll/payslips', params)] ]),
  attendanceImpact: (params = { month: new Date().getMonth() + 1, year: new Date().getFullYear() }) => get('v1/staff-attendance/monthly-report', params),
  reimbursements: () => get('v1/reimbursements'),
  reimbursementSummary: () => get('v1/reimbursements/summary'),
  reports: (params) => get('reports/fees/collection', params),
  profile: () => get('v1/staff/me'),
  attendance: (params = { period: 'month' }) => get('v1/staff-attendance/my-history', params),
  leave: async () => {
    const [profile, categories] = await Promise.all([get('v1/staff/me'), get('v1/leave-categories')]);
    const staffId = profile?.staffId ?? profile?.StaffId ?? profile?.id ?? profile?.Id;
    if (!staffId) return { profile, categories, history: [] };
    const history = await get(`v1/staff-attendance/leave/history/staff/${encodeURIComponent(staffId)}`);
    return { profile, categories, history };
  },
  holidays: (params) => get('v1/holidays', params),
  settings: () => get('v1/fee-payments/gateway/config'),
};

export function accountantRows(payload) {
  if (Array.isArray(payload)) return payload;
  for (const key of ['items', 'records', 'data', 'results', 'payments', 'payslips', 'structures', 'feeTypes', 'details']) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  const nestedRows = Object.entries(payload || {}).filter(([, value]) => Array.isArray(value));
  if (nestedRows.length) return nestedRows.flatMap(([section, rows]) => rows.map(row => ({ ...row, _section: section })));
  return payload && typeof payload === 'object' ? [payload] : [];
}
