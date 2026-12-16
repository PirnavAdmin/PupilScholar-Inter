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

function standardizeGroupCode(rawCode, rawName = '') {
  const base = String(rawCode || '').trim() || String(rawName || '').trim();
  const normalized = base.toUpperCase().replace(/[\s_]+/g, '-').replace(/[^A-Z0-9-]+/g, '').replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');
  if (!normalized) return '';
  const separated = normalized.match(/^([A-Z0-9]+(?:-[A-Z0-9]+)*)-(\d+)$/);
  if (separated) return `${separated[1]}-${parseInt(separated[2], 10) || 1}`;
  const attached = normalized.match(/^([A-Z0-9-]*?[A-Z])(\d+)$/);
  if (attached) return `${attached[1]}-${parseInt(attached[2], 10) || 1}`;
  return `${normalized}-1`;
}

export const adminApi = {
  dashboard: (scope = {}) => combine([
    ['summary', () => get('v1/dashboard/summary', scope)], ['recentActivity', () => get('v1/dashboard/recent-activity', { ...scope, pageSize: 5 })],
  ]),
  students: (scope = {}) => get('v1/students', scope),
  admissions: (scope = {}) => get('v1/student-admissions', scope),
  staff: (scope = {}) => get('v1/staff', scope),
  fees: (scope = {}) => combine([
    ['structures', () => get('v1/fees/structures', scope)], ['collection', () => get('v1/fees/collection', scope)], ['due', () => get('v1/fees/due', scope)],
  ]),
  academics: (scope = {}) => combine([
    ['levels', () => get('v1/academic-levels', scope)], ['groups', () => get('v1/groups', scope)],
  ]),
  syllabus: (scope = {}) => get('v1/syllabus', scope),
  boards: () => get('v1/boards'),
  programs: () => get('v1/programs'),
  async createProgram(programName, isActive = true) {
    try {
      const response = await apiClient.post('v1/programs', { programName, isActive });
      return unwrapApiData(response.data);
    } catch (error) {
      const status = error.response?.status ? `HTTP ${error.response.status}` : 'No response from server';
      throw new Error(`v1/programs (${status}): ${error.response?.data?.message || error.response?.data?.Message || error.message || 'Request failed'}`);
    }
  },
  groupById: id => get(`v1/groups/${encodeURIComponent(id)}`),
  academicLevels: (scope = {}) => get('v1/academic-levels', scope),
  groups: async (boardId) => {
    if (!boardId) return [];
    const data = await get('v1/groups', { boardId });
    const source = Array.isArray(data) ? data : data?.items || data?.Items || data?.records || data?.Records || [];
    const matchesBoard = row => {
      const rowBoardId = row?.boardId ?? row?.BoardId;
      return rowBoardId != null && String(rowBoardId) === String(boardId);
    };
    return Array.isArray(source) ? source.filter(matchesBoard) : data;
  },
  subjects: (scope = {}) => get('v1/subjects', scope),
  sections: (scope = {}) => get('v1/Sections', scope),
  timetable: (scope = {}) => get('v1/timetable', scope),
  calendar: (scope = {}) => get('v1/academic-calendar', scope),
  holidays: (scope = {}) => get('v1/holidays', scope),
  inventory: (scope = {}) => combine([
    ['items', () => get('v1/inventory/items', { ...scope, includeInactive: true })], ['categories', () => get('v1/inventory/categories', { ...scope, includeInactive: true })],
    ['suppliers', () => get('v1/inventory/suppliers', { ...scope, includeInactive: true })], ['dashboard', () => get('v1/inventory/dashboard', scope)],
  ]),
  sectionAllocation: (scope = {}) => get('v1/students', scope),
  attendance: (scope = {}) => get('v1/attendance/admin/students', scope),
  promotion: (scope = {}) => combine([
    ['eligible', () => get('v1/promotions/eligible', scope)], ['history', () => get('v1/promotions/history', scope)],
  ]),
  transport: (scope = {}) => get('v1/transport/dashboard', scope),
  departments: (scope = {}) => combine([
    ['departments', () => get('v1/departments', scope)], ['designations', () => get('v1/designations', scope)],
  ]),
  staffAttendance: (scope = {}) => get('v1/staff-attendance/load', scope),
  staffLeave: (scope = {}) => combine([
    ['categories', () => get('v1/leave-categories', scope)], ['requests', () => get('v1/staff-attendance/leave/history', scope)],
  ]),
  reimbursements: (scope = {}) => get('v1/reimbursements', scope),
  examinations: (scope = {}) => get('v1/examinations', scope),
  marks: (scope = {}) => get('v1/results', scope),
  results: (scope = {}) => get('v1/results/published', scope),
  payroll: (scope = {}) => combine([
    ['summary', () => get('v1/Payroll/summary', scope)], ['payslips', () => get('v1/Payroll/payslips', scope)],
  ]),
  certificates: (scope = {}) => get('certificates', scope),
  reports: (scope = {}) => get('reports/dashboard', scope),
  hostel: (scope = {}) => get('v1/hostel/dashboard', scope),
  canteen: (scope = {}) => get('v1/canteen-dashboard/summary', scope),
  settings: () => combine([
    ['academicYears', () => get('v1/academic-years')], ['boards', () => get('v1/boards')],
    ['campuses', () => get('v1/campuses')], ['roles', () => get('v1/roles')],
  ]),
  async saveRecord(route, payload, record, section) {
    const entity = String(section || '').toLowerCase();
    const configurations = {
      admingroups: ['v1/groups', 'groupId', 'id'],
      adminsubjects: ['v1/subjects', 'subjectId', 'id'],
      adminsections: ['v1/Sections', 'sectionId', 'id'],
      admincalendar: ['v1/academic-calendar', 'calendarId', 'id'],
      adminholidays: ['v1/holidays', 'holidayId', 'id'],
      admindepartments: entity.includes('designation') ? ['v1/designations', 'designationId', 'id'] : ['v1/departments', 'departmentId', 'id'],
      adminexaminations: ['v1/examinations', 'examinationId', 'id'],
      adminadmissions: ['v1/student-admissions', 'admissionId', 'id'],
    };
    const config = configurations[String(route).toLowerCase()];
    if (!config) throw new Error('This module does not support mobile create or edit yet.');
    const id = record && (record[config[1]] ?? record[config[2]] ?? record.Id ?? record.ID);
    const body = { ...payload };
    if (String(route).toLowerCase() === 'admingroups') {
      body.boardId = Number(body.boardId);
      body.groupName = String(body.groupName || '').trim();
      body.groupCode = standardizeGroupCode(body.groupCode, body.groupName);
      body.description = String(body.description || '').trim() || null;
      body.programIds = String(body.programIds || '').split(',').map(value => Number(value.trim())).filter(Number.isFinite);
      body.isActive = String(body.isActive).toLowerCase() !== 'false';
    }
    const response = id
      ? await apiClient.put(`${config[0]}/${encodeURIComponent(id)}`, body)
      : await apiClient.post(config[0], body);
    return unwrapApiData(response.data);
  },
  async deleteRecord(route, record, section) {
    const entity = String(section || '').toLowerCase();
    const configurations = {
      admingroups: ['v1/groups', 'groupId', 'id'],
      adminsubjects: ['v1/subjects', 'subjectId', 'id'],
      adminsections: ['v1/Sections', 'sectionId', 'id'],
      admincalendar: ['v1/academic-calendar', 'calendarId', 'id'],
      adminholidays: ['v1/holidays', 'holidayId', 'id'],
      admindepartments: entity.includes('designation') ? ['v1/designations', 'designationId', 'id'] : ['v1/departments', 'departmentId', 'id'],
      adminexaminations: ['v1/examinations', 'examinationId', 'id'],
    };
    const config = configurations[String(route).toLowerCase()];
    if (!config) throw new Error('Delete is not available for this module in mobile yet.');
    const id = record?.[config[1]] ?? record?.[config[2]] ?? record?.Id ?? record?.ID;
    if (id == null) throw new Error('This record is missing its identifier.');
    await apiClient.delete(`${config[0]}/${encodeURIComponent(id)}`);
  },
  async admissionAction(record, action, details = {}) {
    const id = record?.admissionId ?? record?.id ?? record?.Id;
    if (id == null) throw new Error('This admission is missing its identifier.');
    const endpoint = action === 'approve' ? 'approve-request' : 'reject-request';
    const payload = action === 'approve'
      ? { remarks: details.remarks || '' }
      : { rejectionReason: details.rejectionReason || '', remarks: details.remarks || '' };
    const response = await apiClient.post(`v1/student-admissions/${encodeURIComponent(id)}/${endpoint}`, payload);
    return unwrapApiData(response.data);
  },
};
