import apiClient, { unwrapApiData } from '../../../services/api';

async function liveRequest(requestFn) {
  try {
    const response = await requestFn();
    return { data: unwrapApiData(response.data), isMock: false };
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.response?.data?.Message ||
      error.message ||
      'Request failed';
    throw new Error(message);
  }
}

export const facultyApi = {
  // Academic Context Lookups
  getCampuses: () => liveRequest(() => apiClient.get('v1/campuses')),

  getBoards: () => liveRequest(() => apiClient.get('v1/boards')),

  getAcademicYears: () => liveRequest(() => apiClient.get('v1/academic-years')),

  // Staff Profile & Onboarding
  getProfile: (staffId) =>
    liveRequest(() =>
      staffId ? apiClient.get(`v1/staff/${staffId}`) : apiClient.get('v1/staff/me')
    ),

  saveProfileDraft: (staffId, payload) =>
    liveRequest(() => {
      if (!staffId) throw new Error('Staff ID is required to save profile draft.');
      return apiClient.post(`v1/staff/${staffId}/save-profile-draft`, payload);
    }),

  submitProfile: (staffId, payload = {}) =>
    liveRequest(() => {
      if (!staffId) throw new Error('Staff ID is required to submit profile.');
      return apiClient.post(`v1/staff/${staffId}/submit-profile`, payload);
    }),

  lookupPincode: (pin) =>
    liveRequest(() => apiClient.get(`v1/locations/pincode/${encodeURIComponent(pin)}`)),

  // Timetable & Classes
  getTimetable: (staffId, params = {}) =>
    liveRequest(() => {
      if (!staffId) throw new Error('Staff ID is required to fetch timetable.');
      return apiClient.get(`v1/timetable/faculty/${staffId}`, { params });
    }),

  getWorkload: (staffId) =>
    liveRequest(() => {
      if (!staffId) throw new Error('Staff ID is required to fetch workload.');
      return apiClient.get(`v1/staff/workload/${staffId}`);
    }),

  // Student Attendance (Daily, Monthly, Defaulters)
  getDailyStudents: (params) =>
    liveRequest(() => apiClient.get('v1/attendance/admin/students', { params })),

  saveBulkAttendance: (payload) =>
    liveRequest(() => apiClient.post('v1/attendance/bulk', payload)),

  getMonthlyReport: (params) =>
    liveRequest(() => apiClient.get('v1/attendance/student-monthly-report', { params })),

  getDefaulters: (params) =>
    liveRequest(() => apiClient.get('v1/attendance/defaulters', { params })),

  sendDefaulterNotice: (studentId, payload = {}) =>
    liveRequest(() => apiClient.post(`v1/attendance/defaulters/${studentId}/notify`, payload)),

  // Marks & Evaluations
  getExaminations: (params = {}) =>
    liveRequest(() => apiClient.get('v1/examinations', { params })),

  getEvaluations: (staffId) =>
    liveRequest(() =>
      apiClient.get('v1/faculty/evaluations', {
        params: staffId ? { facultyId: staffId } : {},
      })
    ),

  getEvaluationStudents: (evalId) =>
    liveRequest(() => apiClient.get(`v1/faculty/evaluations/${evalId}/students`)),

  saveMarksDraft: (evalId, payload) =>
    liveRequest(() => apiClient.put(`v1/faculty/evaluations/${evalId}/marks`, payload)),

  submitMarksEvaluation: (evalId, payload) =>
    liveRequest(() => apiClient.post(`v1/faculty/evaluations/${evalId}/submit`, payload)),

  // Exam Duties
  getExamDuties: (staffId) =>
    liveRequest(() =>
      apiClient.get('v1/examinations/duties', {
        params: staffId ? { staffId } : {},
      })
    ),

  confirmExamDuty: (dutyId) =>
    liveRequest(() => apiClient.post(`v1/examinations/duties/${dutyId}/confirm`)),

  // Self Attendance (My Attendance)
  getMyTodayStatus: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/my-today')),

  punchIn: (payload = {}) =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-in', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Faculty Self Check-In via Mobile App',
        ...payload,
      })
    ),

  punchOut: (payload = {}) =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-out', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Faculty Self Check-Out via Mobile App',
        ...payload,
      })
    ),

  getMyAttendanceHistory: (period = 'week') =>
    liveRequest(() => apiClient.get('v1/staff-attendance/my-history', { params: { period } })),

  submitRegularization: (payload) =>
    liveRequest(() => apiClient.post('v1/staff-attendance/regularize', payload)),

  // Staff Leave
  getLeaveCategories: () =>
    liveRequest(() => apiClient.get('v1/leave-categories')),

  getMyLeaveHistory: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/leave/my-history')),

  applyLeave: (payload) =>
    liveRequest(() => apiClient.post('v1/staff-attendance/leave', payload)),

  cancelLeave: (leaveId) =>
    liveRequest(() =>
      apiClient.post(`v1/staff-attendance/leave/${leaveId}/action`, {
        status: 'Cancelled',
        rejectionReason: 'Cancelled by employee',
      })
    ),

  // Salary & Payslips
  getPayslips: (params = {}) =>
    liveRequest(() => apiClient.get('v1/Payroll/my-payslips', { params })),

  getPayslipById: (payslipId) =>
    liveRequest(() => apiClient.get(`v1/Payroll/payslips/${payslipId}`)),

  // Reimbursements
  getMyClaims: (params = {}) =>
    liveRequest(() => apiClient.get('v1/reimbursements/my-claims', { params })),

  submitReimbursementClaim: (payload) =>
    liveRequest(() => apiClient.post('v1/reimbursements', payload)),

  // Holidays
  getHolidays: (params = {}) =>
    liveRequest(() => apiClient.get('v1/holidays', { params: { pageSize: 100, ...params } })),

  // Settings
  getSettings: () => liveRequest(() => apiClient.get('v1/staff/settings')),

  updatePreferences: (preferences) =>
    liveRequest(() => apiClient.put('v1/staff/settings/preferences', preferences)),

  changePassword: (payload) =>
    liveRequest(() => apiClient.post('v1/staff/settings/change-password', payload)),

  // Notifications
  getNotifications: () =>
    liveRequest(() => apiClient.get('v1/super-admin/notifications')),

  markNotificationRead: (id) =>
    liveRequest(() => apiClient.post(`v1/super-admin/notifications/${encodeURIComponent(id)}/read`)),
};
