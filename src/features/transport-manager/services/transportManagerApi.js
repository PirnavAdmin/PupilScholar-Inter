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

export const transportManagerApi = {
  // Dashboard
  getDashboard: () =>
    liveRequest(() => apiClient.get('v1/transport/dashboard')),

  // Vehicles & Maintenance
  getVehicles: () =>
    liveRequest(() => apiClient.get('v1/transport/vehicles')),

  createVehicle: (payload) =>
    liveRequest(() => apiClient.post('v1/transport/vehicles', payload)),

  updateVehicle: (id, payload) =>
    liveRequest(() =>
      apiClient.put(`v1/transport/vehicles/${encodeURIComponent(id)}`, payload)
    ),

  getMaintenance: () =>
    liveRequest(() => apiClient.get('v1/transport/maintenance')),

  createMaintenance: (payload) =>
    liveRequest(() => apiClient.post('v1/transport/maintenance', payload)),

  // Drivers & Attendants
  getDrivers: () =>
    liveRequest(() => apiClient.get('v1/transport/drivers')),

  createDriver: (payload) =>
    liveRequest(() => apiClient.post('v1/transport/drivers', payload)),

  getAttendants: () =>
    liveRequest(() => apiClient.get('v1/transport/attendants')),

  // Routes & Assignments
  getRoutes: () =>
    liveRequest(() => apiClient.get('v1/transport/routes')),

  createRoute: (payload) =>
    liveRequest(() => apiClient.post('v1/transport/routes', payload)),

  getVehicleAssignments: () =>
    liveRequest(() => apiClient.get('v1/transport/vehicle-assignments')),

  createVehicleAssignment: (payload) =>
    liveRequest(() => apiClient.post('v1/transport/vehicle-assignments', payload)),

  getStudentAssignments: () =>
    liveRequest(() => apiClient.get('v1/transport/student-assignments')),

  createStudentAssignment: (payload) =>
    liveRequest(() => apiClient.post('v1/transport/student-assignments', payload)),

  // Operations: Trips & GPS
  getTrips: () =>
    liveRequest(() => apiClient.get('v1/transport/operations/trips')),

  createTrip: (payload) =>
    liveRequest(() => apiClient.post('v1/transport/operations/trips', payload)),

  getGpsFeed: () =>
    liveRequest(() => apiClient.get('v1/transport/operations/gps')),

  // Reports
  getReport: (reportType) =>
    liveRequest(() =>
      apiClient.get(`v1/transport/reports/${encodeURIComponent(reportType)}`)
    ),

  // HR & Finance: Staff Attendance
  getMyAttendanceToday: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/my-today')),

  punchIn: (payload = {}) =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-in', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Transport Manager Punch In',
        ...payload,
      })
    ),

  punchOut: (payload = {}) =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-out', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Transport Manager Punch Out',
        ...payload,
      })
    ),

  getMyAttendanceHistory: (period = 'month') =>
    liveRequest(() =>
      apiClient.get('v1/staff-attendance/my-history', { params: { period } })
    ),

  submitRegularization: (payload) =>
    liveRequest(() => apiClient.post('v1/staff-attendance/regularize', payload)),

  // HR & Finance: Staff Leave
  getMyLeaves: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/leave/my-history')),

  applyLeave: (payload) =>
    liveRequest(() => apiClient.post('v1/staff-attendance/leave', payload)),

  // HR & Finance: Salary & Payslips
  getPayslips: () =>
    liveRequest(() => apiClient.get('v1/Payroll/my-payslips')),

  getPayslipDetail: (payslipId) =>
    liveRequest(() =>
      apiClient.get(`v1/Payroll/payslips/${encodeURIComponent(payslipId)}`)
    ),

  // HR & Finance: Holidays
  getHolidays: (params = {}) =>
    liveRequest(() =>
      apiClient.get('v1/holidays', { params: { page: 1, pageSize: 50, ...params } })
    ),

  // Administration: Staff Settings
  getSettings: () =>
    liveRequest(() => apiClient.get('v1/staff/settings')),

  updatePreferences: (payload) =>
    liveRequest(() => apiClient.put('v1/staff/settings/preferences', payload)),

  changePassword: (payload) =>
    liveRequest(() => apiClient.post('v1/staff/settings/change-password', payload)),
};
