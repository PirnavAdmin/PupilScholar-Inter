import apiClient, { unwrapApiData } from '../../../services/api';
import canteenManagerApi, { asArray } from '../../canteenManager/services/canteenManagerApi';
import cashierApi from '../../canteenCashier/services/cashierApi';
import {
  extractPrepTimestamps,
  isOrderApprovedForStaff,
  isStatusCompleted,
  parseUtcDate,
} from '../utils/kdsHelpers';

async function liveRequest(requestFn) {
  try {
    const response = await requestFn();
    return { data: unwrapApiData(response.data), raw: response.data, isMock: false };
  } catch (error) {
    const err = new Error(
      error.response?.data?.message ||
        error.response?.data?.Message ||
        error.message ||
        'Request failed'
    );
    err.status = error.response?.status;
    throw err;
  }
}

export const kdsApi = {
  // Single assigned outlet lock
  getMyAssignedOutlet: (user) => cashierApi.getMyAssignedOutlet(user),

  // Cashier-approved Orders
  getApprovedOrders: async (outletId) => {
    const params = outletId ? { outletId } : {};
    const list = await canteenManagerApi.getOrders(params);
    return (list || [])
      .filter((o) => !outletId || !o.outletId || String(o.outletId) === String(outletId))
      .filter(isOrderApprovedForStaff)
      .map((o) => ({ ...o, ...extractPrepTimestamps(o) }));
  },

  getOrderById: async (id) => {
    const raw = await cashierApi.getOrderById(id);
    return raw ? { ...raw, ...extractPrepTimestamps(raw) } : raw;
  },

  startPreparation: async (order, operatorName = 'Kitchen Staff') => {
    const startedAt = new Date().toISOString();
    const res = await liveRequest(() =>
      apiClient.patch(`v1/canteen-orders/${encodeURIComponent(order.id ?? order.orderId)}/status`, {
        status: 'Preparing',
        note: `PREP_STARTED:${startedAt} by ${operatorName}`,
        operator: operatorName,
        preparationStartedAt: startedAt,
        prepStartedAt: startedAt,
      })
    );
    return res.data;
  },

  markReadyForPickup: async (order, operatorName = 'Kitchen Staff') => {
    const endIso = new Date().toISOString();
    let dur = 0;
    const startDt = parseUtcDate(order.prepStartedAt);
    if (startDt) {
      dur = Math.max(0, Math.floor((Date.now() - startDt.getTime()) / 1000));
    }
    const noteParts = [`end=${endIso}`];
    if (order.prepStartedAt) noteParts.unshift(`start=${order.prepStartedAt}`);
    if (dur > 0) noteParts.push(`dur=${dur}s`);

    return liveRequest(() =>
      apiClient.patch(`v1/canteen-orders/${encodeURIComponent(order.id ?? order.orderId)}/status`, {
        status: 'Ready for Pickup',
        note: `PREP_DONE:${noteParts.join(';')} by ${operatorName}`,
        operator: operatorName,
        prepCompletedAt: endIso,
      })
    );
  },

  confirmPickupHandover: async (order, operatorName = 'Counter Staff') => {
    const collectedAt = new Date().toISOString();
    return liveRequest(() =>
      apiClient.patch(`v1/canteen-orders/${encodeURIComponent(order.id ?? order.orderId)}/status`, {
        status: 'Completed',
        note: `ORDER_COLLECTED:${collectedAt} by ${operatorName}`,
        operator: operatorName,
      })
    );
  },

  cancelOrder: (id, reason) => canteenManagerApi.cancelOrder(id, reason),

  verifyPickupToken: async (tokenQuery) => {
    const q = String(tokenQuery || '').trim();
    if (!q) throw new Error('Please enter a valid counter token or Order ID.');
    const res = await liveRequest(() =>
      apiClient.get('v1/canteen-orders/verify-pickup', { token: q })
    );
    const raw = res.data?.order ?? res.data;
    if (!raw || (typeof raw === 'object' && Object.keys(raw).length === 0)) {
      throw new Error(`No matching order found for "${q}".`);
    }
    if (isStatusCompleted(raw.status)) {
      throw new Error(
        `Order #${raw.token || raw.id} has ALREADY been collected. Duplicate pickup blocked.`
      );
    }
    const stLower = String(raw.status || '').toLowerCase();
    if (stLower === 'cancelled' || stLower === 'refunded') {
      throw new Error(`Order #${raw.token || raw.id} was ${raw.status} and cannot be collected.`);
    }
    return raw;
  },

  // Live KDS Stations from Categories + Outlet Menu
  getKitchenStationsAndPrepMap: async (outletId) => {
    const [catRes, menuRes] = await Promise.allSettled([
      canteenManagerApi.getCategories(),
      canteenManagerApi.getMenuItems(),
    ]);
    const categories = catRes.status === 'fulfilled' ? catRes.value || [] : [];
    const menuItems = menuRes.status === 'fulfilled' ? menuRes.value || [] : [];

    const outletCatIds = new Set();
    const byMenuItemId = {};
    const byItemName = {};
    const prepById = {};
    const prepByName = {};

    menuItems.forEach((m) => {
      if (outletId && m.outletId && String(m.outletId) !== String(outletId)) return;
      const catId = m.categoryId ?? m.CategoryId;
      if (catId) outletCatIds.add(String(catId));
      const mId = m.id ?? m.menuItemId;
      const mName = String(m.name || m.itemName || '').trim().toLowerCase();
      if (catId) {
        if (mId) byMenuItemId[String(mId)] = String(catId);
        if (mName) byItemName[mName] = String(catId);
      }
      const prep = Number(m.preparationTimeMinutes ?? m.prepTimeMinutes ?? m.prepTime ?? 0);
      if (prep > 0) {
        if (mId) prepById[String(mId)] = prep;
        if (mName) prepByName[mName] = prep;
      }
    });

    const activeCats = categories
      .filter((c) => !c.status || String(c.status).toLowerCase() === 'active')
      .sort((a, b) => Number(a.displayOrder ?? 999) - Number(b.displayOrder ?? 999));

    const scoped =
      outletCatIds.size > 0
        ? activeCats.filter((c) => outletCatIds.has(String(c.id ?? c.categoryId)))
        : activeCats;

    const stations = (scoped.length > 0 ? scoped : activeCats)
      .map((c) => ({
        id: String(c.id ?? c.categoryId ?? ''),
        name: c.name || c.categoryName || '',
      }))
      .filter((s) => s.id && s.name);

    return {
      stations,
      itemStationMap: { byMenuItemId, byItemName },
      itemPrepTimeMap: { byMenuItemId: prepById, byItemName: prepByName },
    };
  },

  // Kitchen Inventory, Batches, Transfers, Requisitions, Expiry/Waste
  getKitchenInventory: async (outletId) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/canteen-inventory/items', {
        params: outletId ? { outletId } : {},
      })
    );
    return asArray(res.data);
  },

  getInventoryBatches: async (outletId) => {
    try {
      const res = await liveRequest(() =>
        apiClient.get('v1/canteen-inventory/batches', {
          params: outletId ? { outletId } : {},
        })
      );
      return asArray(res.data);
    } catch (err) {
      if (err.status === 403 || err.status === 404) return [];
      throw err;
    }
  },

  getInventoryLedger: async (outletId) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/canteen-inventory/ledger', {
        params: outletId ? { outletId } : {},
      })
    );
    return asArray(res.data);
  },

  recordUsageOrWaste: ({
    ingredientId,
    movementType = 'Stock Out',
    quantity,
    batchNumber = null,
    reference = null,
    reason = 'Kitchen preparation usage',
    performedBy = 'Kitchen Staff',
  }) =>
    liveRequest(() =>
      apiClient.post('v1/canteen-inventory/movements', {
        ingredientId: Number(ingredientId),
        movementType,
        quantity: Number(quantity),
        batchNumber,
        expiryDate: null,
        reference: reference || `${movementType === 'Wastage' ? 'WASTE' : 'USE'}-${Date.now().toString().slice(-4)}`,
        reason,
        performedBy,
      })
    ),

  getStockRequests: async (outletId) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/canteen-inventory/stock-requests', {
        params: outletId ? { outletId } : {},
      })
    );
    return asArray(res.data);
  },

  createStockRequest: (payload) =>
    liveRequest(() => apiClient.post('v1/canteen-inventory/stock-requests', payload)),

  confirmStockReceipt: async ({ requestId, ingredientId, itemName, receivedQuantity, unit, category, outletId, performedBy }) => {
    if (requestId) {
      await liveRequest(() =>
        apiClient.patch(`v1/canteen-inventory/stock-requests/${encodeURIComponent(requestId)}/received`)
      );
    }
    const qty = Number(receivedQuantity || 0);
    if (qty > 0 && ingredientId) {
      await liveRequest(() =>
        apiClient.post('v1/canteen-inventory/movements', {
          ingredientId: Number(ingredientId),
          movementType: 'Stock In',
          quantity: qty,
          reference: `REQ-${requestId || 'RCV'}`,
          reason: `Received ${itemName || 'stock'} at kitchen`,
          performedBy: performedBy || 'Kitchen Staff',
        })
      );
    }
    return true;
  },

  deleteStockRequest: (requestId) =>
    liveRequest(() =>
      apiClient.delete(`v1/canteen-inventory/stock-requests/${encodeURIComponent(requestId)}`)
    ),

  // Staff HR Self-Service
  getMyTodayStatus: () => canteenManagerApi.getMyTodayStatus(),
  punchIn: () =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-in', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Canteen Kitchen Staff Check-In via Mobile App',
      })
    ),
  punchOut: () =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-out', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Canteen Kitchen Staff Check-Out via Mobile App',
      })
    ),
  getMyAttendanceHistory: (period = 'month') => canteenManagerApi.getMyAttendanceHistory(period),
  getMyLeaveHistory: () => canteenManagerApi.getMyLeaveHistory(),
  getLeaveCategories: () => canteenManagerApi.getLeaveCategories(),
  applyLeave: (payload) => canteenManagerApi.applyLeave(payload),
  getMyClaims: () => canteenManagerApi.getMyClaims(),
  submitReimbursementClaim: (payload) => canteenManagerApi.submitReimbursementClaim(payload),
  getHolidays: (params = {}) => canteenManagerApi.getHolidays(params),
  changePassword: (payload) => canteenManagerApi.changePassword(payload),
};

export { asArray };
export default kdsApi;
