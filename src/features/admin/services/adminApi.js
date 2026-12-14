import apiClient, { unwrapApiData } from '../../../services/api';

async function get(path, params) {
  try {
    const response = await apiClient.get(path, { params: { PageNumber: 1, PageSize: 100, ...params } });
    return unwrapApiData(response.data);
  } catch (error) {
    const status = error.response?.status ? `HTTP ${error.response.status}` : 'No response from server';
    throw new Error(`${path} (${status}): ${error.response?.data?.message || error.response?.data?.Message || error.message || 'Request failed'}`);
  }
}

async function combine(sections) {
  const settled = await Promise.allSettled(sections.map(([, request]) => request()));
  const data = {};
  const errors = [];
  settled.forEach((result, index) => {
    if (result.status === 'fulfilled') data[sections[index][0]] = result.value;
    else errors.push(result.reason?.message || `${sections[index][0]} could not be loaded.`);
  });
  if (!Object.keys(data).length) throw new Error(errors.join('\n') || 'This screen could not be loaded.');
  return { ...data, errors };
}

export const adminApi = {
  dashboard: () => combine([
    ['summary', () => get('v1/dashboard/summary')], ['recentActivity', () => get('v1/dashboard/recent-activity', { pageSize: 5 })],
  ]),
  students: () => get('v1/students'),
  admissions: () => get('v1/student-admissions'),
  staff: () => get('v1/staff'),
  fees: () => combine([
    ['structures', () => get('v1/fees/structures')], ['collection', () => get('v1/fees/collection')], ['due', () => get('v1/fees/due')],
  ]),
  academics: () => combine([
    ['levels', () => get('v1/academic-levels')], ['groups', () => get('v1/groups')],
  ]),
  syllabus: () => get('v1/syllabus'),
  groups: () => get('v1/groups'),
  subjects: () => get('v1/subjects'),
  sections: () => get('v1/Sections'),
  timetable: () => get('v1/timetable'),
  calendar: () => get('v1/academic-calendar'),
  holidays: () => get('v1/holidays'),
  inventory: () => combine([
    ['items', () => get('v1/inventory/items', { includeInactive: true })], ['categories', () => get('v1/inventory/categories', { includeInactive: true })],
    ['suppliers', () => get('v1/inventory/suppliers', { includeInactive: true })], ['dashboard', () => get('v1/inventory/dashboard')],
  ]),
  sectionAllocation: () => get('v1/students'),
  attendance: () => get('v1/attendance/admin/students'),
  promotion: () => combine([
    ['eligible', () => get('v1/promotions/eligible')], ['history', () => get('v1/promotions/history')],
  ]),
  transport: () => get('v1/transport/dashboard'),
  departments: () => combine([
    ['departments', () => get('v1/departments')], ['designations', () => get('v1/designations')],
  ]),
  staffAttendance: () => get('v1/staff-attendance/load'),
  staffLeave: () => combine([
    ['categories', () => get('v1/leave-categories')], ['requests', () => get('v1/staff-attendance/leave/history')],
  ]),
  reimbursements: () => get('v1/reimbursements'),
  examinations: () => get('v1/examinations'),
  marks: () => get('v1/results'),
  results: () => get('v1/results/published'),
  payroll: () => combine([
    ['summary', () => get('v1/Payroll/summary')], ['payslips', () => get('v1/Payroll/payslips')],
  ]),
  certificates: () => get('certificates'),
  reports: () => get('reports/dashboard'),
  hostel: () => get('v1/hostel/dashboard'),
  canteen: () => get('v1/canteen-dashboard/summary'),
  settings: () => combine([
    ['academicYears', () => get('v1/academic-years')], ['boards', () => get('v1/boards')],
    ['campuses', () => get('v1/campuses')], ['roles', () => get('v1/roles')],
  ]),
};
