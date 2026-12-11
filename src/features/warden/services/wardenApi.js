import apiClient, { unwrapApiData } from '../../../services/api';

function asArray(value) {
  const data = unwrapApiData(value);
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.items)) return data.items;
  if (data && Array.isArray(data.records)) return data.records;
  if (data && Array.isArray(data.logs)) return data.logs;
  if (data && Array.isArray(data.data)) return data.data;
  if (data && Array.isArray(data.$values)) return data.$values;
  return [];
}

async function liveRequest(requestFn) {
  try {
    const response = await requestFn();
    return {
      data: unwrapApiData(response.data),
      raw: response.data,
      isMock: false,
    };
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.response?.data?.Message ||
      error.message ||
      'Request failed';
    throw new Error(message);
  }
}

export const wardenApi = {
  // Hostel Dashboard & Master Data
  getDashboard: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/dashboard', { params })),

  getBlocks: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/blocks', { params })),

  getRoomTypes: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/room-types', { params })),

  getRooms: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/rooms', { params })),

  createRoom: (payload) =>
    liveRequest(() => apiClient.post('v1/hostel/rooms', payload)),

  updateRoom: (id, payload) =>
    liveRequest(() => apiClient.put(`v1/hostel/rooms/${encodeURIComponent(id)}`, payload)),

  getBeds: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/beds', { params })),

  createBed: (payload) =>
    liveRequest(() =>
      apiClient.post('v1/hostel/beds', {
        roomId: Number(payload?.roomId),
        bedNumber: String(payload?.bedNumber || 'BED-1').trim(),
        bedStatus: payload?.bedStatus || 'Available',
        status: payload?.status || 'Active',
      })
    ),

  updateBed: (id, payload) =>
    liveRequest(() => apiClient.put(`v1/hostel/beds/${encodeURIComponent(id)}`, payload)),

  // Student Allocations & Complaints
  getStudentAllocations: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/student-allocations', { params })),

  createStudentAllocation: (payload) =>
    liveRequest(() => apiClient.post('v1/hostel/student-allocations', payload)),

  vacateStudentAllocation: (id, payload = {}) =>
    liveRequest(() =>
      apiClient.put(`v1/hostel/student-allocations/${encodeURIComponent(id)}/vacate`, payload)
    ),

  getStudentsDropdown: (params = {}) =>
    liveRequest(() => apiClient.get('v1/students', { params: { pageSize: 200, ...params } })),

  createComplaint: (payload) =>
    liveRequest(() => apiClient.post('v1/hostel/complaints', payload)),

  // Hostel Attendance Register
  getHostelAttendance: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/attendance', { params })),

  saveHostelAttendance: (payload) =>
    liveRequest(() => apiClient.post('v1/hostel/attendance', payload)),

  bulkSaveHostelAttendance: (payload) =>
    liveRequest(() => apiClient.post('v1/hostel/attendance/bulk', payload)),

  updateHostelAttendance: (id, payload) =>
    liveRequest(() => apiClient.put(`v1/hostel/attendance/${encodeURIComponent(id)}`, payload)),

  // Outpass & Leave Management
  getOutpasses: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/outpass-leave', { params })),

  createOutpass: (payload) =>
    liveRequest(() => apiClient.post('v1/hostel/outpass-leave', payload)),

  approveOutpass: (id, payload) =>
    liveRequest(() =>
      apiClient.put(`v1/hostel/outpass-leave/${encodeURIComponent(id)}/approval`, payload)
    ),

  // Transfer & Vacate Workflow
  getTransfers: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/transfer-vacate', { params })),

  createTransfer: (payload) =>
    liveRequest(() => apiClient.post('v1/hostel/transfer-vacate', payload)),

  approveTransfer: (id, payload) =>
    liveRequest(() =>
      apiClient.put(`v1/hostel/transfer-vacate/${encodeURIComponent(id)}/approval`, payload)
    ),

  settleTransfer: (id, payload) =>
    liveRequest(() =>
      apiClient.put(`v1/hostel/transfer-vacate/${encodeURIComponent(id)}/settlement`, payload)
    ),

  completeTransfer: (id) =>
    liveRequest(() =>
      apiClient.post(`v1/hostel/transfer-vacate/${encodeURIComponent(id)}/complete`, {})
    ),

  // Hostel Reports & Fee Configs
  getOccupancyReport: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/reports/occupancy', { params })),

  getStudentsReport: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/reports/students', { params })),

  getAttendanceReport: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/reports/attendance', { params })),

  getOutpassReport: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/reports/outpass-leave', { params })),

  getTransferReport: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/reports/transfer-vacate', { params })),

  getHostelFees: (params = {}) =>
    liveRequest(() => apiClient.get('v1/hostel/fees', { params })),

  // Warden Personal Workspace (Attendance, Leave, Holidays, Reimbursements, Security)
  getMyTodayStatus: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/my-today')),

  punchIn: (payload = {}) =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-in', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Warden Self Check-In via Mobile App',
        ...payload,
      })
    ),

  punchOut: (payload = {}) =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-out', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Warden Self Check-Out via Mobile App',
        ...payload,
      })
    ),

  getMyAttendanceHistory: (period = 'month') =>
    liveRequest(() =>
      apiClient.get('v1/staff-attendance/my-history', { params: { period } })
    ),

  getMyRegularizations: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/regularizations')),

  submitRegularization: (payload) =>
    liveRequest(() => apiClient.post('v1/staff-attendance/regularize', payload)),

  getMyLeaveHistory: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/leave/my-history')),

  applyLeave: (payload) =>
    liveRequest(() => apiClient.post('v1/staff-attendance/leave', payload)),

  getLeaveCategories: () =>
    liveRequest(() => apiClient.get('v1/leave-categories')),

  getHolidays: (params = {}) =>
    liveRequest(() =>
      apiClient.get('v1/holidays', { params: { page: 1, pageSize: 200, ...params } })
    ),

  getReimbursementSummary: () =>
    liveRequest(() => apiClient.get('v1/reimbursements/summary')),

  getMyClaims: (params = {}) =>
    liveRequest(() => apiClient.get('v1/reimbursements/my-claims', { params })),

  submitReimbursementClaim: (payload) =>
    liveRequest(() => apiClient.post('v1/reimbursements', payload)),

  getMyProfile: () =>
    liveRequest(() => apiClient.get('v1/staff/me')),

  changePassword: async (payload) => {
    try {
      return await liveRequest(() =>
        apiClient.post('v1/staff/settings/change-password', payload)
      );
    } catch {
      return liveRequest(() => apiClient.post('Auth/change-password', payload));
    }
  },

  getNotifications: async (params = {}) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/notifications', {
        params: { page: 1, pageSize: 40, unreadOnly: false, ...params },
      })
    );
    const items = asArray(res.data);
    return {
      data: items,
      unreadCount: items.filter((n) => !n?.isRead && !n?.read).length,
    };
  },
};

export { asArray };
export default wardenApi;
