import apiClient, { unwrapApiData } from '../../../services/api';

// Helper matching CMS-Inter announcement audience filter for Non-Teaching Staff
export function isRegardingNonTeachingStaff(ann) {
  if (!ann) return false;
  const target = String(ann.targetAudience || ann.audience || '').trim().toLowerCase();
  if (
    !target ||
    target === 'all' ||
    target === 'everyone' ||
    target === 'general' ||
    target === 'campus-wide' ||
    target === 'general / campus-wide'
  ) {
    return true;
  }
  if (
    target === 'teaching faculty' ||
    target === 'teaching staff' ||
    target === 'faculty' ||
    target === 'teachers' ||
    target.includes('teaching faculty')
  ) {
    return false;
  }
  return (
    target.includes('non-teaching') ||
    target.includes('nonteaching') ||
    target.includes('all staff') ||
    target.includes('all employees') ||
    (target.includes('staff') && !target.includes('teaching only') && !target.includes('faculty only'))
  );
}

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

export const nonTeachingApi = {
  getCampuses: () => liveRequest(() => apiClient.get('v1/campuses')),

  // Profile
  getProfile: () => liveRequest(() => apiClient.get('v1/staff/me')),

  updateContact: (payload) =>
    liveRequest(() => apiClient.put('v1/staff/me/contact', payload)),

  // Attendance & Punch
  getTodayStatus: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/my-today')),

  punchIn: (remarks = 'Non-Teaching Mobile Punch In') =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-in', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks,
      })
    ),

  punchOut: (remarks = 'Non-Teaching Mobile Punch Out') =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-out', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks,
      })
    ),

  getMyAttendanceHistory: (period = 'month') =>
    liveRequest(() => apiClient.get('v1/staff-attendance/my-history', { params: { period } })),

  submitRegularization: (payload) =>
    liveRequest(() => apiClient.post('v1/staff-attendance/regularize', payload)),

  // Leave
  getLeaveCategories: () =>
    liveRequest(() => apiClient.get('v1/leave-categories')),

  getLeaveHistory: () =>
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

  // Tasks & Work Orders
  getMyTasks: () => liveRequest(() => apiClient.get('v1/staff-tasks/my')),

  createTask: (payload) =>
    liveRequest(() => apiClient.post('v1/staff-tasks', payload)),

  updateTaskStatus: async (taskId, status) => {
    await liveRequest(() => apiClient.put(`v1/staff-tasks/${taskId}/status`, { status }));
    return liveRequest(() => apiClient.get('v1/staff-tasks/my'));
  },

  // Announcements
  getAnnouncements: async (campusId) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/dashboard/notices', { params: campusId ? { campusId } : {} })
    );
    const list = Array.isArray(res.data) ? res.data.filter(isRegardingNonTeachingStaff) : [];
    return { data: list, isMock: false };
  },

  // Department Portal
  getDepartmentPortalData: (department) =>
    liveRequest(() =>
      apiClient.get('v1/non-teaching/department-portal/data', { params: { department } })
    ),

  // Support Tickets
  getSupportTickets: () =>
    liveRequest(() => apiClient.get('v1/support-tickets/my')),

  createSupportTicket: (payload) =>
    liveRequest(() => apiClient.post('v1/support-tickets', payload)),

  // Payslips
  getPayslips: () => liveRequest(() => apiClient.get('v1/Payroll/my-payslips')),

  // Front Desk & Enquiries
  getEnquiries: (params = {}) =>
    liveRequest(() =>
      apiClient.get('v1/enquiries', { params: { page: 1, pageSize: 100, ...params } })
    ),

  getEnquiryStats: (campusId) =>
    liveRequest(() =>
      apiClient.get('v1/enquiries/stats', { params: campusId ? { campusId } : {} })
    ),

  takeChargeEnquiry: (id) =>
    liveRequest(() => apiClient.post(`v1/enquiries/${encodeURIComponent(id)}/take-charge`, {})),

  updateEnquiryStatus: (id, payload) =>
    liveRequest(() => apiClient.put(`v1/enquiries/${encodeURIComponent(id)}/status`, payload)),

  // Settings & Notifications
  getSettings: () => liveRequest(() => apiClient.get('v1/staff/settings')),

  updatePreferences: (preferences) =>
    liveRequest(() => apiClient.put('v1/staff/settings/preferences', preferences)),

  changePassword: (payload) =>
    liveRequest(() => apiClient.post('v1/staff/settings/change-password', payload)),

  getNotifications: async () => {
    const res = await liveRequest(() =>
      apiClient.get('v1/notifications', { params: { page: 1, pageSize: 50, unreadOnly: false } })
    );
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.data)
      ? res.data.data
      : Array.isArray(res.data?.items)
      ? res.data.items
      : [];
    return { data: list, isMock: false };
  },

  markNotificationRead: async (id) => {
    try {
      return await liveRequest(() => apiClient.put(`v1/notifications/${encodeURIComponent(id)}/read`));
    } catch {
      return liveRequest(() => apiClient.post(`v1/notifications/${encodeURIComponent(id)}/read`));
    }
  },
};
