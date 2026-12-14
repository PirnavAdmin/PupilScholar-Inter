import apiClient, { unwrapApiData } from '../../../services/api';

function asArray(payload) {
  const data = unwrapApiData(payload);
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.items)) return data.items;
  if (data && Array.isArray(data.Items)) return data.Items;
  if (data && Array.isArray(data.categories)) return data.categories;
  if (data && Array.isArray(data.requests)) return data.requests;
  if (data && Array.isArray(data.records)) return data.records;
  if (data && Array.isArray(data.data)) return data.data;
  if (data && Array.isArray(data.$values)) return data.$values;
  return [];
}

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

export function normalizeOutlet(dto) {
  if (!dto) return null;
  const rawId = dto.outletId ?? dto.id ?? '';
  const numId = Number(rawId) || 1;
  const name = String(dto.name || dto.outletName || `Outlet ${numId}`).trim();
  const code = dto.code || `OUT-0${numId}`;
  let admin = null;
  if (dto.adminContactJson) {
    try {
      admin =
        typeof dto.adminContactJson === 'string'
          ? JSON.parse(dto.adminContactJson)
          : dto.adminContactJson;
    } catch {
      admin = null;
    }
  }
  return {
    ...dto,
    id: String(rawId),
    outletId: numId,
    code,
    name,
    location: dto.location || 'Main Campus',
    openingTime: dto.openTime || dto.openingTime || '08:00',
    closingTime: dto.closeTime || dto.closingTime || '16:30',
    contactPhone: dto.contactPhone || dto.contactNumber || admin?.phone || '',
    contactEmail: dto.contactEmail || admin?.email || '',
    fssaiLicenseNumber: dto.fssaiLicenseNo || dto.fssaiLicenseNumber || '',
    fssaiValidTill: dto.fssaiValidTill ? String(dto.fssaiValidTill).split('T')[0] : '',
    assignedChef: dto.assignedChef || admin?.assignedChef || admin?.chef || '',
    assignedCashier: dto.assignedCashier || admin?.assignedCashier || admin?.cashier || '',
    assignedStaff: Array.isArray(dto.assignedStaff ?? admin?.assignedStaff)
      ? dto.assignedStaff ?? admin?.assignedStaff
      : [],
    status: dto.status || 'Active',
    isOrderAcceptanceEnabled: dto.isOrderAcceptanceEnabled !== false,
  };
}

export const canteenManagerApi = {
  // Dashboard & Analytics
  getDashboardSummary: (outletId) =>
    liveRequest(() =>
      apiClient.get('v1/canteen-dashboard/summary', {
        params: outletId && outletId !== 'ALL' ? { outletId } : {},
      })
    ),

  getLiveOrders: (outletId) =>
    liveRequest(() =>
      apiClient.get('v1/canteen-dashboard/live-orders', {
        params: outletId && outletId !== 'ALL' ? { outletId } : {},
      })
    ),

  getTopSelling: (outletId) =>
    liveRequest(() =>
      apiClient.get('v1/canteen-dashboard/top-selling', {
        params: outletId && outletId !== 'ALL' ? { outletId } : {},
      })
    ),

  getStockAlerts: (outletId) =>
    liveRequest(() =>
      apiClient.get('v1/canteen-dashboard/stock-alerts', {
        params: outletId && outletId !== 'ALL' ? { outletId } : {},
      })
    ),

  getOutletSales: () =>
    liveRequest(() => apiClient.get('v1/canteen-dashboard/outlet-sales')),

  // Outlets & Staff
  getOutlets: async () => {
    const res = await liveRequest(() => apiClient.get('v1/canteen-outlets'));
    return asArray(res.data)
      .map(normalizeOutlet)
      .filter(Boolean)
      .filter(
        (o) =>
          o.code !== 'WH-01' && !String(o.name || '').toLowerCase().includes('warehouse')
      )
      .sort((a, b) => Number(a.outletId) - Number(b.outletId));
  },

  createOutlet: (data) =>
    liveRequest(() =>
      apiClient.post('v1/canteen-outlets', {
        code: String(data.code || '').trim().toUpperCase(),
        name: String(data.name || '').trim(),
        location: data.location || 'Main Campus',
        openTime: data.openingTime || '08:00',
        closeTime: data.closingTime || '16:30',
        fssaiLicenseNo: data.fssaiLicenseNumber || null,
        fssaiValidTill: data.fssaiValidTill || null,
        contactNumber: String(data.contactPhone || '').trim() || null,
        status: data.status || 'Active',
        isOrderAcceptanceEnabled: data.isOrderAcceptanceEnabled !== false,
        workingDays:
          data.workingDays ||
          'Monday,Tuesday,Wednesday,Thursday,Friday,Saturday',
        adminContactJson: JSON.stringify({
          name: data.managerName || 'Canteen Manager',
          role: 'Canteen Manager',
          email: data.contactEmail || '',
          phone: data.contactPhone || '',
          assignedChef: data.assignedChef || '',
          assignedCashier: data.assignedCashier || '',
        }),
      })
    ),

  updateOutlet: (id, data) =>
    liveRequest(() =>
      apiClient.put(`v1/canteen-outlets/${encodeURIComponent(id)}`, {
        name: String(data.name || '').trim(),
        location: data.location || 'Main Campus',
        openTime: data.openingTime || '08:00',
        closeTime: data.closingTime || '16:30',
        fssaiLicenseNo: data.fssaiLicenseNumber || null,
        fssaiValidTill: data.fssaiValidTill || null,
        contactNumber: String(data.contactPhone || '').trim() || null,
        status: data.status || 'Active',
        isOrderAcceptanceEnabled: data.isOrderAcceptanceEnabled !== false,
        workingDays:
          data.workingDays ||
          'Monday,Tuesday,Wednesday,Thursday,Friday,Saturday',
        adminContactJson: JSON.stringify({
          name: data.managerName || 'Canteen Manager',
          role: 'Canteen Manager',
          email: data.contactEmail || '',
          phone: data.contactPhone || '',
          assignedChef: data.assignedChef || '',
          assignedCashier: data.assignedCashier || '',
        }),
      })
    ),

  toggleOutletStatus: (id) =>
    liveRequest(() => apiClient.patch(`v1/canteen-outlets/${encodeURIComponent(id)}/status`)),

  getOutletStaffOptions: async () => {
    try {
      const res = await liveRequest(() => apiClient.get('v1/canteen-outlets/staff-options'));
      return asArray(res.data);
    } catch {
      const res = await liveRequest(() =>
        apiClient.get('v1/staff', { params: { pageSize: 200 } })
      );
      return asArray(res.data);
    }
  },

  // Categories
  getCategories: async () => {
    const res = await liveRequest(() => apiClient.get('v1/canteen-categories'));
    return asArray(res.data);
  },

  createCategory: (data) =>
    liveRequest(() =>
      apiClient.post('v1/canteen-categories', {
        name: String(data.name || '').trim(),
        description: String(data.description || '').trim(),
        displayOrder: Number(data.displayOrder) || 1,
        status: data.status || 'Active',
      })
    ),

  updateCategory: (id, data) =>
    liveRequest(() =>
      apiClient.put(`v1/canteen-categories/${encodeURIComponent(id)}`, {
        name: String(data.name || '').trim(),
        description: String(data.description || '').trim(),
        displayOrder: Number(data.displayOrder) || 1,
        status: data.status || 'Active',
      })
    ),

  toggleCategoryStatus: (id) =>
    liveRequest(() =>
      apiClient.patch(`v1/canteen-categories/${encodeURIComponent(id)}/status`)
    ),

  deleteCategory: (id) =>
    liveRequest(() => apiClient.delete(`v1/canteen-categories/${encodeURIComponent(id)}`)),

  // Menu Management
  getMenuItems: async () => {
    const res = await liveRequest(() => apiClient.get('v1/canteen-menu'));
    return asArray(res.data);
  },

  createMenuItem: (data) =>
    liveRequest(() => apiClient.post('v1/canteen-menu', data)),

  updateMenuItem: (id, data) =>
    liveRequest(() => apiClient.put(`v1/canteen-menu/${encodeURIComponent(id)}`, data)),

  toggleMenuStatus: (id) =>
    liveRequest(() => apiClient.patch(`v1/canteen-menu/${encodeURIComponent(id)}/status`)),

  toggleMenuPublish: (id) =>
    liveRequest(() => apiClient.patch(`v1/canteen-menu/${encodeURIComponent(id)}/publish`)),

  deleteMenuItem: (id) =>
    liveRequest(() => apiClient.delete(`v1/canteen-menu/${encodeURIComponent(id)}`)),

  resetDailyCapacity: (force = false) =>
    liveRequest(() => apiClient.post(`v1/canteen-menu/reset-capacity?force=${Boolean(force)}`)),

  // Orders Management
  getOrders: async (params = {}) => {
    const res = await liveRequest(() => apiClient.get('v1/canteen-orders', { params }));
    return asArray(res.data);
  },

  updateOrderStatus: (id, status, note = '') =>
    liveRequest(() =>
      apiClient.patch(`v1/canteen-orders/${encodeURIComponent(id)}/status`, {
        status,
        note: note || undefined,
      })
    ),

  cancelOrder: (id, reason) =>
    liveRequest(() =>
      apiClient.post(`v1/canteen-orders/${encodeURIComponent(id)}/cancel`, { reason })
    ),

  refundOrder: (id) =>
    liveRequest(() => apiClient.post(`v1/canteen-orders/${encodeURIComponent(id)}/refund`)),

  // Canteen Inventory & Procurement
  getInventoryItems: async () => {
    const res = await liveRequest(() => apiClient.get('v1/canteen-inventory/items'));
    return asArray(res.data);
  },

  createInventoryItem: (data) =>
    liveRequest(() =>
      apiClient.post('v1/canteen-inventory/items', {
        ingredientName: String(data.ingredientName || '').trim(),
        category: data.category || 'Groceries',
        availableQuantity: Number(data.availableQuantity || 0),
        unit: data.unit || 'kg',
        reorderLevel: Number(data.reorderLevel || 10),
        costPerUnit: Number(data.costPerUnit || 0),
        outletId: Number(data.outletId || 1),
        batchNumber: data.batchNumber || null,
        expiryDate: data.expiryDate || null,
        status: data.status || 'In Stock',
      })
    ),

  recordStockMovement: (data) =>
    liveRequest(() =>
      apiClient.post('v1/canteen-inventory/movements', {
        ingredientId: Number(data.ingredientId),
        movementType: data.movementType,
        quantity: Number(data.quantity),
        batchNumber: data.batchNumber || null,
        expiryDate: data.expiryDate || null,
        reference: data.reference || null,
        reason: data.reason,
        performedBy: data.performedBy || null,
      })
    ),

  getInventoryLedger: async () => {
    const res = await liveRequest(() => apiClient.get('v1/canteen-inventory/ledger'));
    return asArray(res.data);
  },

  getStockRequests: async () => {
    const res = await liveRequest(() => apiClient.get('v1/canteen-inventory/stock-requests'));
    return asArray(res.data);
  },

  fulfillStockRequest: (id) =>
    liveRequest(() =>
      apiClient.patch(`v1/canteen-inventory/stock-requests/${encodeURIComponent(id)}/received`)
    ),

  rejectStockRequest: (id) =>
    liveRequest(() =>
      apiClient.delete(`v1/canteen-inventory/stock-requests/${encodeURIComponent(id)}`)
    ),

  getPurchaseOrders: async () => {
    const res = await liveRequest(() => apiClient.get('v1/canteen-inventory/purchase-orders'));
    return asArray(res.data);
  },

  createPurchaseOrder: (data) =>
    liveRequest(() => apiClient.post('v1/canteen-inventory/purchase-orders', data)),

  updatePOStatus: (id, status) =>
    liveRequest(() =>
      apiClient.patch(`v1/canteen-inventory/purchase-orders/${encodeURIComponent(id)}/status`, {
        status,
      })
    ),

  getSuppliers: async () => {
    const res = await liveRequest(() => apiClient.get('v1/canteen-inventory/suppliers'));
    return asArray(res.data);
  },

  createSupplier: (data) =>
    liveRequest(() => apiClient.post('v1/canteen-inventory/suppliers', data)),

  // Feedback
  getFeedback: async () => {
    const res = await liveRequest(() => apiClient.get('v1/canteen-feedback'));
    return asArray(res.data);
  },

  resolveFeedback: (id, { status = 'Resolved', notes = '' }) =>
    liveRequest(() =>
      apiClient.post(`v1/canteen-feedback/${encodeURIComponent(id)}/resolve`, {
        status,
        notes,
      })
    ),

  // Wallets (Manager Administration)
  getTopUpRequests: async (params = {}) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/canteen-wallets/topups', { params })
    );
    return asArray(res.data);
  },

  getAllWallets: async (params = {}) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/canteen-wallets', { params })
    );
    return asArray(res.data);
  },

  getWalletTransactions: async (walletId) => {
    const res = await liveRequest(() =>
      apiClient.get(`v1/canteen-wallets/${encodeURIComponent(walletId)}/transactions`)
    );
    return asArray(res.data);
  },

  reviewTopUpRequest: (topUpRequestId, { approve, reason = '' }) =>
    liveRequest(() =>
      apiClient.post(`v1/canteen-wallets/topups/${encodeURIComponent(topUpRequestId)}/review`, {
        approve: Boolean(approve),
        reason: reason.trim() || undefined,
      })
    ),

  adjustWalletBalance: (walletId, { userId, adjustmentType, amount, reason }) => {
    const query = userId && Number(walletId) <= 0 ? `?userId=${Number(userId)}` : '';
    return liveRequest(() =>
      apiClient.post(`v1/canteen-wallets/${encodeURIComponent(walletId)}/adjust${query}`, {
        adjustmentType,
        amount: Number(amount),
        reason: String(reason || '').trim(),
      })
    );
  },

  // Reports & Settings
  getSalesReport: (params = {}) =>
    liveRequest(() => apiClient.get('v1/canteen-reports/sales', { params })),

  getItemsReport: (params = {}) =>
    liveRequest(() => apiClient.get('v1/canteen-reports/items', { params })),

  getSettings: () =>
    liveRequest(() => apiClient.get('v1/canteen-settings')),

  updatePaymentSettings: (payload) =>
    liveRequest(() => apiClient.put('v1/canteen-settings/payments', payload)),

  updateOrderRules: (payload) =>
    liveRequest(() => apiClient.put('v1/canteen-settings/rules', payload)),

  // Staff HR Self-Service
  getMyTodayStatus: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/my-today')),

  punchIn: () =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-in', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Canteen Manager Check-In via Mobile App',
      })
    ),

  punchOut: () =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-out', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Canteen Manager Check-Out via Mobile App',
      })
    ),

  getMyAttendanceHistory: (period = 'month') =>
    liveRequest(() =>
      apiClient.get('v1/staff-attendance/my-history', { params: { period } })
    ),

  getMyLeaveHistory: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/leave/my-history')),

  getLeaveCategories: async () => {
    const res = await liveRequest(() => apiClient.get('v1/leave-categories'));
    return asArray(res.data);
  },

  applyLeave: (payload) =>
    liveRequest(() => apiClient.post('v1/staff-attendance/leave', payload)),

  getMyClaims: async () => {
    const res = await liveRequest(() => apiClient.get('v1/reimbursements/my-claims'));
    return asArray(res.data);
  },

  submitReimbursementClaim: (payload) =>
    liveRequest(() => apiClient.post('v1/reimbursements', payload)),

  getHolidays: async (params = {}) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/holidays', { params: { page: 1, pageSize: 200, ...params } })
    );
    return asArray(res.data);
  },

  changePassword: async (payload) => {
    try {
      return await liveRequest(() =>
        apiClient.post('v1/staff/settings/change-password', payload)
      );
    } catch {
      return liveRequest(() => apiClient.post('Auth/change-password', payload));
    }
  },
};

export { asArray };
export default canteenManagerApi;
