import apiClient, { resolveBackendUrl, resolveMediaUrl, unwrapApiData } from '../../../services/api';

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

  getPeriodStructuresContext: (params = {}) =>
    liveRequest(() => apiClient.get('v1/period-structures/context', { params })),

  getPeriods: (params = {}) =>
    liveRequest(() => apiClient.get('v1/periods', { params })),

  getSubjectAllocations: (staffId, params = {}) =>
    liveRequest(() => {
      if (!staffId) throw new Error('Staff ID is required to fetch subject allocations.');
      return apiClient.get(`v1/staff/${staffId}/subject-allocations`, { params });
    }),

  getMyPermissions: () =>
    liveRequest(() => apiClient.get('v1/roles/my-permissions')),

  getStaffPhotoUrl: (staffId, rawPath) => {
    if (rawPath) return resolveMediaUrl(rawPath);
    return staffId ? resolveBackendUrl(`/api/v1/staff/${staffId}/photo`) : '';
  },

  getOfferLetterUrl: (staffId) =>
    staffId ? resolveBackendUrl(`/api/v1/staff/${staffId}/offer-letter`) : '',

  getProfilePdfUrl: (staffId) =>
    staffId ? resolveBackendUrl(`/api/v1/staff/${staffId}/profile-pdf`) : '',

  // Student Attendance (Daily, Monthly, Defaulters)
  getDailyStudents: (params) =>
    liveRequest(() => apiClient.get('v1/attendance/admin/students', { params })),

  getSectionAttendanceToday: async (params) => {
    try {
      return await liveRequest(() => apiClient.get('v1/attendance/admin/students', { params }));
    } catch {
      return liveRequest(() => apiClient.get('v1/attendance/students', { params }));
    }
  },

  getSectionStudentsRoster: (sectionId) =>
    liveRequest(() => apiClient.get(`v1/students/section/${sectionId}`)),

  getSectionStudents: (params) =>
    liveRequest(() => apiClient.get('v1/students', { params: { pageSize: 200, ...params } })),

  saveBulkAttendance: (payload) =>
    liveRequest(() => apiClient.post('v1/attendance/admin/bulk-save', payload)),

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

  saveMarksDraft: async (evalId, payload) => {
    try {
      return await liveRequest(() => apiClient.put(`v1/faculty/evaluations/${evalId}/marks`, payload));
    } catch {
      return liveRequest(() => apiClient.post(`v1/faculty/evaluations/${evalId}/marks`, payload));
    }
  },

  saveMarksBulk: (payload) =>
    liveRequest(() => apiClient.post('v1/marks/bulk', payload)),

  submitMarksEvaluation: (evalId, payload) =>
    liveRequest(() => apiClient.post(`v1/faculty/evaluations/${evalId}/submit`, payload)),

  resubmitMarksEvaluation: (evalId, payload) =>
    liveRequest(() => apiClient.post(`v1/faculty/evaluations/${evalId}/resubmit`, payload)),

  // Exam Duties
  getExamDuties: (staffId) =>
    liveRequest(() =>
      apiClient.get('v1/examinations/duties', {
        params: staffId ? { staffId } : {},
      })
    ),

  confirmExamDuty: (dutyId) =>
    liveRequest(() => apiClient.post(`v1/examinations/duties/${dutyId}/confirm`)),

  getStaffDropdown: (params = {}) =>
    liveRequest(() => apiClient.get('v1/staff/dropdown', { params })),

  reassignExamDuty: (dutyId, payload) =>
    liveRequest(() => apiClient.post(`v1/examinations/duties/${dutyId}/reassign`, payload)),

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

  getLeaveCategorySummary: () =>
    liveRequest(() => apiClient.get('v1/leave-categories/summary')),

  createLeaveCategory: (payload) =>
    liveRequest(() => apiClient.post('v1/leave-categories', payload)),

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
  getPayslips: async (params = {}) => {
    try {
      return await liveRequest(() => apiClient.get('v1/Payroll/my-payslips', { params }));
    } catch {
      return liveRequest(() => apiClient.get('v1/Payroll/payslips', { params }));
    }
  },

  getAllPayrollPayslips: (params = {}) =>
    liveRequest(() => apiClient.get('v1/Payroll/payslips', { params })),

  getPayslipById: (payslipId) =>
    liveRequest(() => apiClient.get(`v1/Payroll/payslips/${payslipId}`)),

  getPayslipPdfUrl: (payslipId) =>
    payslipId ? resolveBackendUrl(`/api/v1/Payroll/payslips/${encodeURIComponent(payslipId)}/download-pdf`) : '',

  // Reimbursements
  getMyClaims: (params = {}) =>
    liveRequest(() => apiClient.get('v1/reimbursements/my-claims', { params })),

  submitReimbursementClaim: (payload) =>
    liveRequest(() => apiClient.post('v1/reimbursements', payload)),

  // Holidays & Upcoming Dashboard Feeds
  getHolidays: (params = {}) =>
    liveRequest(() => apiClient.get('v1/holidays', { params: { pageSize: 100, ...params } })),

  getHolidaysSummary: (params = {}) =>
    liveRequest(() => apiClient.get('v1/holidays/summary', { params })),

  getUpcomingHolidays: async (params = {}) => {
    try {
      return await liveRequest(() =>
        apiClient.get('v1/dashboard/upcoming-holidays', { params: { limit: 20, ...params } })
      );
    } catch {
      return liveRequest(() =>
        apiClient.get('v1/holidays', { params: { pageSize: 20, status: 'Active', ...params } })
      );
    }
  },

  getUpcomingExaminations: async (params = {}) => {
    try {
      return await liveRequest(() =>
        apiClient.get('v1/dashboard/upcoming-examinations', { params })
      );
    } catch {
      return liveRequest(() => apiClient.get('v1/examinations', { params }));
    }
  },

  // Settings
  getSettings: () => liveRequest(() => apiClient.get('v1/staff/settings')),

  updatePreferences: (preferences) =>
    liveRequest(() => apiClient.put('v1/staff/settings/preferences', preferences)),

  changePassword: (payload) =>
    liveRequest(() => apiClient.post('v1/staff/settings/change-password', payload)),

  // Notifications (Standard Staff/User Portal Endpoints)
  getNotifications: async (params = {}) => {
    try {
      const response = await apiClient.get('v1/notifications', {
        params: { page: 1, pageSize: 50, unreadOnly: false, ...params },
      });
      const payload = response.data || {};
      const list = Array.isArray(payload.data)
        ? payload.data
        : Array.isArray(payload.items)
        ? payload.items
        : Array.isArray(unwrapApiData(payload))
        ? unwrapApiData(payload)
        : [];
      const unreadCount =
        typeof payload.unreadCount === 'number'
          ? payload.unreadCount
          : list.filter((n) => !n.isRead).length;
      return { data: list, total: payload.total ?? list.length, unreadCount, isMock: false };
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.Message ||
        error.message ||
        'Failed to load notifications';
      throw new Error(message);
    }
  },

  getNotificationHistory: (limit = 20) =>
    liveRequest(() => apiClient.get('v1/notifications/history', { params: { limit } })),

  getUnreadNotificationCount: () =>
    liveRequest(() => apiClient.get('v1/notifications/unread-count')),

  markNotificationRead: async (id) => {
    try {
      return await liveRequest(() => apiClient.put(`v1/notifications/${encodeURIComponent(id)}/read`));
    } catch {
      return liveRequest(() => apiClient.post(`v1/notifications/${encodeURIComponent(id)}/read`));
    }
  },

  markAllNotificationsRead: async () => {
    try {
      return await liveRequest(() => apiClient.put('v1/notifications/read-all'));
    } catch {
      return liveRequest(() => apiClient.post('v1/notifications/read-all'));
    }
  },

  // Syllabus Management
  getSyllabusOverview: (params = {}) =>
    liveRequest(() => apiClient.get('v1/syllabus/overview', { params })),

  getSyllabusList: (params = {}) =>
    liveRequest(() => apiClient.get('v1/syllabus', { params })),

  getSyllabusDetails: (id) =>
    liveRequest(() => apiClient.get(`v1/syllabus/${encodeURIComponent(id)}`)),

  getSyllabusLookups: (params = {}) =>
    liveRequest(() => apiClient.get('v1/syllabus/lookups', { params })),

  getSyllabusTeachingPlans: (params = {}) =>
    liveRequest(() => apiClient.get('v1/syllabus/teaching-plans', { params })),

  getSyllabusTeachingPlan: (id) =>
    liveRequest(() => apiClient.get(`v1/syllabus/teaching-plans/${encodeURIComponent(id)}`)),

  getSyllabusProgress: (params = {}) =>
    liveRequest(() => apiClient.get('v1/syllabus/progress', { params })),

  updateSyllabusProgress: (planId, payload) =>
    liveRequest(() => apiClient.put(`v1/syllabus/progress/${encodeURIComponent(planId)}`, payload)),

  getSyllabusPdfUrl: (id) =>
    id ? resolveBackendUrl(`/api/v1/syllabus/${encodeURIComponent(id)}/pdf`) : '',

  // Question Papers (Previous Year Papers)
  getPreviousYearPapers: (params = {}) =>
    liveRequest(() => apiClient.get('v1/examinations/previous-year-papers', { params })),

  getPreviousYearPaperFileUrl: (fileId) =>
    fileId
      ? resolveBackendUrl(`/api/v1/examinations/previous-year-papers/${encodeURIComponent(fileId)}/file`)
      : '',

  getPreviousYearPaperDownloadUrl: (fileId) =>
    fileId
      ? resolveBackendUrl(`/api/v1/examinations/previous-year-papers/${encodeURIComponent(fileId)}/download`)
      : '',
};
