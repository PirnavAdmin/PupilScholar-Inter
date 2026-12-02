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

export const driverApi = {
  // Dashboard & Route
  getDashboard: () =>
    liveRequest(() => apiClient.get('v1/transport/driver/dashboard')),

  getRoute: () =>
    liveRequest(() => apiClient.get('v1/transport/driver/route')),

  // Trips (GET, Start, End)
  getTrips: () =>
    liveRequest(() => apiClient.get('v1/transport/driver/trips')),

  startTrip: (tripId, payload = {}) =>
    liveRequest(() =>
      apiClient.post(`v1/transport/driver/trips/${encodeURIComponent(tripId)}/start`, payload)
    ),

  endTrip: (tripId, payload = {}) =>
    liveRequest(() =>
      apiClient.post(`v1/transport/driver/trips/${encodeURIComponent(tripId)}/end`, payload)
    ),

  // Student Manifest (GET, Single POST, Bulk POST)
  getStudents: () =>
    liveRequest(() => apiClient.get('v1/transport/driver/students')),

  markStudentAttendance: (studentId, status) =>
    liveRequest(() =>
      apiClient.post(
        `v1/transport/driver/students/${encodeURIComponent(studentId)}/attendance`,
        { status }
      )
    ),

  markBulkStudentAttendance: (records) =>
    liveRequest(() =>
      apiClient.post('v1/transport/driver/students/attendance/bulk', { records })
    ),

  // Live Navigation / GPS Location
  getCurrentGps: () =>
    liveRequest(() => apiClient.get('v1/transport/driver/gps/current')),

  sendGpsLocation: (coords) =>
    liveRequest(() => apiClient.post('v1/transport/driver/gps/location', coords)),

  // Staff Attendance (Self-Service Punch In / Out / History / Regularization)
  getTodayAttendance: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/my-today')),

  checkIn: (payload = {}) =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-in', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Driver Mobile Punch In',
        ...payload,
      })
    ),

  checkOut: (payload = {}) =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-out', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Driver Mobile Punch Out',
        ...payload,
      })
    ),

  getAttendanceHistory: (period = 'month') =>
    liveRequest(() =>
      apiClient.get('v1/staff-attendance/my-history', { params: { period } })
    ),

  requestRegularization: (payload) =>
    liveRequest(() => apiClient.post('v1/staff-attendance/regularize', payload)),

  // Leave Management
  getLeaves: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/leave/my-history')),

  applyLeave: (payload) =>
    liveRequest(() => apiClient.post('v1/staff-attendance/leave', payload)),

  // My Payslips (Payroll API)
  getPayslips: () =>
    liveRequest(() => apiClient.get('v1/Payroll/my-payslips')),

  getPayslipDetail: (payslipId) =>
    liveRequest(() =>
      apiClient.get(`v1/Payroll/payslips/${encodeURIComponent(payslipId)}`)
    ),

  // Trip Reports
  getTripReports: () =>
    liveRequest(() => apiClient.get('v1/transport/driver/reports')),

  // Holidays
  getHolidays: (params = {}) =>
    liveRequest(() =>
      apiClient.get('v1/holidays', { params: { page: 1, pageSize: 50, ...params } })
    ),

  // Notifications
  getNotifications: () =>
    liveRequest(() => apiClient.get('v1/super-admin/notifications')),

  markAllNotificationsRead: async () => {
    const res = await liveRequest(() => apiClient.get('v1/super-admin/notifications'));
    const list = Array.isArray(res.data) ? res.data : res.data?.items || [];
    const unread = list.filter((item) => !item.isRead && item.id !== undefined);
    await Promise.allSettled(
      unread.map((item) =>
        apiClient.post(`v1/super-admin/notifications/${encodeURIComponent(item.id)}/read`)
      )
    );
    return { data: { success: true }, isMock: false };
  },

  // Profile & Settings
  getProfile: () =>
    liveRequest(() => apiClient.get('v1/transport/driver/profile')),

  updateContact: (payload) =>
    liveRequest(() => apiClient.put('v1/transport/driver/profile/contact', payload)),

  updatePreferences: (payload) =>
    liveRequest(() => apiClient.put('v1/staff/settings/preferences', payload)),

  changePassword: (payload) =>
    liveRequest(() => apiClient.post('v1/staff/settings/change-password', payload)),
};
