import apiClient, { unwrapApiData } from '../../../services/api';
import canteenManagerApi, {
  asArray,
  normalizeOutlet,
} from '../../canteenManager/services/canteenManagerApi';

async function liveRequest(requestFn) {
  try {
    const response = await requestFn();
    return { data: unwrapApiData(response.data), raw: response.data, isMock: false };
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.response?.data?.Message ||
      error.message ||
      'Request failed';
    throw new Error(message);
  }
}

/**
 * Resolves the single outlet locked to the signed-in Cashier.
 * Strictly mirrors CashierDashboardPage / AssignedOutletGuard resolution order.
 */
export const cashierApi = {
  getMyAssignedOutlet: async (user = null) => {
    try {
      const res = await liveRequest(() => apiClient.get('v1/canteen-outlets/my-assigned'));
      const data = res.data;
      const rawOutlet = Array.isArray(data) ? data[0] : data;
      const normalized = normalizeOutlet(rawOutlet);
      if (normalized && normalized.outletId) return normalized;
    } catch {
      // Fallback to outlet list matched against user.outletId / email / name
    }

    const outlets = await canteenManagerApi.getOutlets();
    const explicitId = user?.outletId ?? user?.assignedOutletId ?? user?.canteenOutletId;
    if (explicitId) {
      const matched = outlets.find((o) => String(o.outletId) === String(explicitId));
      if (matched) return matched;
    }

    const userEmail = String(user?.email || '').trim().toLowerCase();
    const userName = String(user?.fullName || user?.name || '').trim().toLowerCase();
    const matchedByStaff = outlets.find((o) => {
      const staff = Array.isArray(o.assignedStaff) ? o.assignedStaff : [];
      if (
        staff.some(
          (s) =>
            (userEmail && String(s.email || '').toLowerCase() === userEmail) ||
            (userName && String(s.name || s.fullName || '').toLowerCase() === userName)
        )
      ) {
        return true;
      }
      return userName && String(o.assignedCashier || '').toLowerCase().includes(userName);
    });
    if (matchedByStaff) return matchedByStaff;

    return outlets[0] || null;
  },

  // Dashboard
  getDashboardSummary: (outletId) => canteenManagerApi.getDashboardSummary(outletId),
  getLiveOrders: (outletId) => canteenManagerApi.getLiveOrders(outletId),
  getTopSelling: (outletId) => canteenManagerApi.getTopSelling(outletId),
  getOutletFeedback: async (outletId) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/canteen-feedback', {
        params: outletId ? { outletId } : {},
      })
    );
    return asArray(res.data);
  },

  // POS Catalog & Orders
  getCategories: () => canteenManagerApi.getCategories(),
  getMenuItems: () => canteenManagerApi.getMenuItems(),
  getSettings: () => canteenManagerApi.getSettings(),
  getOrders: (params = {}) => canteenManagerApi.getOrders(params),
  getOrderById: async (id) => {
    const res = await liveRequest(() =>
      apiClient.get(`v1/canteen-orders/${encodeURIComponent(id)}`)
    );
    return res.data;
  },
  createOrder: (payload) =>
    liveRequest(() => apiClient.post('v1/canteen-orders', payload)),
  updateOrderStatus: (id, status, note = '') =>
    canteenManagerApi.updateOrderStatus(id, status, note),
  cancelOrder: (id, reason) => canteenManagerApi.cancelOrder(id, reason),
  refundOrder: (id) => canteenManagerApi.refundOrder(id),
  verifyPickup: (payload) =>
    liveRequest(() => apiClient.post('v1/canteen-orders/verify-pickup', payload)),

  // Campus Wallets (Cashier review-only: NO manual balance adjustment)
  getTopUpRequests: (params = {}) => canteenManagerApi.getTopUpRequests(params),
  reviewTopUpRequest: (id, payload) => canteenManagerApi.reviewTopUpRequest(id, payload),
  getAllWallets: (params = {}) => canteenManagerApi.getAllWallets(params),
  getWalletTransactions: (walletId) => canteenManagerApi.getWalletTransactions(walletId),

  // Outlet-locked Reports
  getSalesReport: (params = {}) => canteenManagerApi.getSalesReport(params),
  getItemsReport: (params = {}) => canteenManagerApi.getItemsReport(params),
  getInventoryLedger: () => canteenManagerApi.getInventoryLedger(),

  // Staff HR Self-Service
  getMyTodayStatus: () => canteenManagerApi.getMyTodayStatus(),
  punchIn: () =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-in', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Canteen Cashier Check-In via Mobile App',
      })
    ),
  punchOut: () =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-out', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Canteen Cashier Check-Out via Mobile App',
      })
    ),
  getMyAttendanceHistory: (period = 'month') =>
    canteenManagerApi.getMyAttendanceHistory(period),
  getMyLeaveHistory: () => canteenManagerApi.getMyLeaveHistory(),
  getLeaveCategories: () => canteenManagerApi.getLeaveCategories(),
  applyLeave: (payload) => canteenManagerApi.applyLeave(payload),
  getMyClaims: () => canteenManagerApi.getMyClaims(),
  submitReimbursementClaim: (payload) =>
    canteenManagerApi.submitReimbursementClaim(payload),
  getHolidays: (params = {}) => canteenManagerApi.getHolidays(params),
  changePassword: (payload) => canteenManagerApi.changePassword(payload),
};

export { asArray };
export default cashierApi;
