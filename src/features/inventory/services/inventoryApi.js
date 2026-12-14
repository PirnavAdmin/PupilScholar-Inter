import apiClient, { unwrapApiData } from '../../../services/api';

function camelObject(obj) {
  if (!obj || typeof obj !== 'object') return {};
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [k.charAt(0).toLowerCase() + k.slice(1), v])
  );
}

function asArray(payload) {
  const data = unwrapApiData(payload);
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.items)) return data.items;
  if (data && Array.isArray(data.Items)) return data.Items;
  if (data && Array.isArray(data.records)) return data.records;
  if (data && Array.isArray(data.data)) return data.data;
  if (data && Array.isArray(data.$values)) return data.$values;
  return [];
}

async function liveRequest(requestFn) {
  try {
    const response = await requestFn();
    const body = response?.data;
    if (body?.success === false || body?.Success === false) {
      throw new Error(body.message || body.Message || 'Request could not be completed.');
    }
    return { data: unwrapApiData(body), raw: body, isMock: false };
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.response?.data?.Message ||
      error.message ||
      'Request failed';
    throw new Error(message);
  }
}

export function normalizeInventoryRecord(kind, rawValue) {
  const r = camelObject(rawValue);
  const idKey = {
    items: 'itemId',
    categories: 'categoryId',
    suppliers: 'supplierId',
    movements: 'transactionId',
    orders: 'orderId',
  }[kind];

  const next = {
    ...r,
    id: String(r[idKey] ?? r.id ?? ''),
  };

  for (const key of ['categoryId', 'supplierId', 'itemId', 'correctionOfId', 'returnOfId']) {
    if (r[key] != null) next[key] = String(r[key]);
  }
  if (Array.isArray(r.categoryIds)) {
    next.categoryIds = r.categoryIds.map(String);
  }
  if (kind === 'items') {
    next.openingQty = Number(r.openingQuantity ?? r.openingQty ?? 0);
    next.quantity = Number(r.quantity ?? r.currentStock ?? 0);
    next.minStock = Number(r.minStock ?? 0);
    next.unitCost = Number(r.unitCost ?? 0);
  }
  if (kind === 'suppliers') {
    next.contact = r.contactPerson ?? r.contact ?? '';
  }
  if (kind === 'orders') {
    next.number = r.orderNumber || next.id;
    next.item = r.itemName || r.item || '';
    next.supplier = r.supplierName || r.supplier || '';
    next.quantity = Number(r.quantity ?? 0);
    next.status = r.status || 'Pending';
    next.unitPrice = Number(r.unitPrice ?? 0);
    next.totalAmount = Number(r.totalAmount ?? 0);
  }
  if (kind === 'movements') {
    next.number = r.transactionNumber || next.id;
    next.date = String(r.transactionDate || r.date || '').slice(0, 10);
    next.type = r.movementType || r.type || '';
    next.quantity = Number(r.quantity ?? 0);
    next.unitCost = Number(r.unitCost ?? 0);
    next.total = Number(r.totalAmount ?? r.total ?? 0);
    next.balance = Number(r.runningBalance ?? r.balance ?? 0);
    next.reference = r.referenceNumber || r.reference || '';
    next.invoice = r.invoiceNumber || r.supplierInvoice || '';
    next.purchaseOrder = r.purchaseOrderNumber || '';
    next.batch = r.batchNumber || '';
    next.recipient = r.recipientName || r.recipient || '';
    next.returnable = Boolean(r.isReturnable ?? r.returnable);
    next.correctionOf = r.correctionOfId == null ? null : String(r.correctionOfId);
    next.returnOf = r.returnOfId == null ? null : String(r.returnOfId);
  }
  return next;
}

function sanitizeInventoryPayload(kind, values) {
  const isMovement = kind === 'stock-in' || kind === 'stock-out';
  const payload = { ...values };
  const aliases = isMovement
    ? {
        date: 'transactionDate',
        reference: 'referenceNumber',
        invoice: 'invoiceNumber',
        purchaseOrder: 'purchaseOrderNumber',
        batch: 'batchNumber',
        recipient: 'recipientName',
        returnable: 'isReturnable',
        number: 'paymentTransactionNumber',
      }
    : { openingQty: 'openingQuantity', contact: 'contactPerson' };

  for (const [src, dest] of Object.entries(aliases)) {
    if (src in payload) {
      payload[dest] = payload[src];
      delete payload[src];
    }
  }

  for (const key of ['categoryId', 'supplierId', 'itemId']) {
    if (key in payload) {
      payload[key] = payload[key] === '' || payload[key] == null ? null : Number(payload[key]);
    }
  }
  if (Array.isArray(payload.categoryIds)) {
    payload.categoryIds = payload.categoryIds.map(Number).filter((n) => Number.isFinite(n) && n > 0);
  }

  const numericKeys = [
    'openingQuantity',
    'unitCost',
    'minStock',
    'reorderQty',
    'issueValue',
    'quantity',
    'totalAmount',
    'total',
  ];
  for (const key of numericKeys) {
    if (key in payload) {
      const parsed = Number(payload[key]);
      payload[key] =
        payload[key] === '' || payload[key] == null || !Number.isFinite(parsed) ? 0 : parsed;
    }
  }

  if ('maxStock' in payload) {
    if (payload.maxStock === '' || payload.maxStock == null) {
      payload.maxStock = null;
    } else {
      const parsed = Number(payload.maxStock);
      payload.maxStock = Number.isFinite(parsed) ? parsed : null;
    }
    if (
      payload.maxStock !== null &&
      payload.minStock != null &&
      payload.maxStock < payload.minStock
    ) {
      payload.maxStock = payload.minStock;
    }
  }

  const dateKeys = [
    'purchaseDate',
    'warrantyDate',
    'expiryDate',
    'expectedReturnDate',
    'lastPurchaseDate',
    'transactionDate',
  ];
  for (const key of dateKeys) {
    if (key in payload) {
      payload[key] =
        payload[key] && String(payload[key]).trim() !== ''
          ? String(payload[key]).trim()
          : null;
    }
  }

  const optionalStrings = [
    'description',
    'brand',
    'model',
    'sku',
    'department',
    'location',
    'rack',
    'supplierItemCode',
    'remarks',
    'alternatePhone',
    'email',
    'gstin',
    'pan',
    'address1',
    'address2',
    'city',
    'state',
    'postalCode',
    'address',
    'paymentTerms',
    'bankName',
    'accountHolder',
    'accountNumber',
    'ifsc',
    'notes',
  ];
  for (const key of optionalStrings) {
    if (key in payload && (payload[key] === '' || payload[key] == null)) {
      payload[key] = null;
    }
  }

  if (kind === 'items') {
    delete payload.lastPurchaseDate;
    if (values.id) {
      delete payload.openingQuantity;
      delete payload.unitCost;
      delete payload.quantity;
      delete payload.openingCost;
      delete payload.createdAt;
      delete payload.updatedAt;
    }
  }

  delete payload.id;
  delete payload.cashReceipt;
  return payload;
}

export const inventoryApi = {
  // Core Store Live State
  loadAllStoreData: async () => {
    const kinds = ['items', 'categories', 'suppliers', 'movements', 'orders'];
    const [itemsRes, catRes, supRes, movRes, ordRes, dashRes] = await Promise.all([
      liveRequest(() => apiClient.get('v1/inventory/items', { params: { includeInactive: true } })),
      liveRequest(() =>
        apiClient.get('v1/inventory/categories', { params: { includeInactive: true } })
      ),
      liveRequest(() =>
        apiClient.get('v1/inventory/suppliers', { params: { includeInactive: true } })
      ),
      liveRequest(() =>
        apiClient.get('v1/inventory/movements', { params: { includeInactive: true } })
      ),
      liveRequest(() => apiClient.get('v1/inventory/orders', { params: { includeInactive: true } })),
      liveRequest(() => apiClient.get('v1/inventory/dashboard')),
    ]);

    const mapped = {
      items: asArray(itemsRes.data).map((r) => normalizeInventoryRecord('items', r)),
      categories: asArray(catRes.data).map((r) => normalizeInventoryRecord('categories', r)),
      suppliers: asArray(supRes.data).map((r) => normalizeInventoryRecord('suppliers', r)),
      movements: asArray(movRes.data).map((r) => normalizeInventoryRecord('movements', r)),
      orders: asArray(ordRes.data).map((r) => normalizeInventoryRecord('orders', r)),
    };

    const dash = camelObject(dashRes.data);
    const activities = asArray(dash.recentActivities || []).map((a) => {
      const c = camelObject(a);
      return {
        ...c,
        id: String(c.activityId ?? c.id ?? ''),
        date: String(c.activityDate || '').slice(0, 10),
        text: c.activityText || c.text || '',
      };
    });

    return {
      ...mapped,
      activities,
      dashboardKpis: camelObject(dash.kpis || dash),
    };
  },

  saveRecord: async (kind, values) => {
    const isMovement = kind === 'stock-in' || kind === 'stock-out';
    const payload = sanitizeInventoryPayload(kind, values);
    const url = isMovement
      ? `v1/inventory/movements/${kind}`
      : `v1/inventory/${kind}${values.id ? `/${encodeURIComponent(values.id)}` : ''}`;
    if (!isMovement && values.id) {
      return liveRequest(() => apiClient.put(url, payload));
    }
    return liveRequest(() => apiClient.post(url, payload));
  },

  getRecordDetail: async (kind, id) => {
    const res = await liveRequest(() =>
      apiClient.get(`v1/inventory/${kind}/${encodeURIComponent(id)}`)
    );
    return normalizeInventoryRecord(kind, res.data);
  },

  getItemLedger: async (itemId, params = {}) => {
    const res = await liveRequest(() =>
      apiClient.get(`v1/inventory/items/${encodeURIComponent(itemId)}/ledger`, { params })
    );
    return asArray(res.data).map((r) => normalizeInventoryRecord('movements', r));
  },

  deactivateRecord: (kind, id) =>
    liveRequest(() =>
      apiClient.patch(`v1/inventory/${kind}/${encodeURIComponent(id)}/deactivate`)
    ),

  deleteRecord: (kind, id) =>
    liveRequest(() => apiClient.delete(`v1/inventory/${kind}/${encodeURIComponent(id)}`)),

  reverseMovement: (movementId) =>
    liveRequest(() =>
      apiClient.post(`v1/inventory/movements/${encodeURIComponent(movementId)}/reverse`)
    ),

  returnMovement: (movementId) =>
    liveRequest(() =>
      apiClient.post(`v1/inventory/movements/${encodeURIComponent(movementId)}/return`)
    ),

  cancelOrder: (orderId) =>
    liveRequest(() =>
      apiClient.patch(`v1/inventory/orders/${encodeURIComponent(orderId)}/cancel`)
    ),

  getReport: async (reportType, dateFrom, dateTo) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/inventory/reports', {
        params: {
          reportType,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
        },
      })
    );
    const data = camelObject(res.data);
    return {
      columns: asArray(data.columns),
      rows: asArray(data.rows).map(camelObject),
    };
  },

  // Staff HR Self-Service & Profile (100% live, zero hardcoded fallback objects)
  getStaffProfile: async (staffId) => {
    const url = staffId ? `v1/staff/${encodeURIComponent(staffId)}` : 'v1/staff/me';
    const res = await liveRequest(() => apiClient.get(url));
    const r = camelObject(res.data);
    return {
      ...r,
      staffId: String(r.staffId ?? staffId ?? ''),
      name:
        r.fullName ||
        r.name ||
        [r.firstName, r.lastName].filter(Boolean).join(' ') ||
        'Inventory Manager',
      email: r.email || r.emailAddress || '',
      phone: r.phone || r.mobile || r.phoneNumber || r.mobileNumber || '',
      employeeId: r.employeeId || r.employeeCode || '',
      department: r.departmentName || r.department || 'Stores & Inventory',
    };
  },

  updateContactPhone: (phone) =>
    liveRequest(() => apiClient.put('v1/staff/me/contact', { phone })),

  changePassword: async (payload) => {
    try {
      return await liveRequest(() =>
        apiClient.post('v1/staff/settings/change-password', payload)
      );
    } catch {
      return liveRequest(() => apiClient.post('Auth/change-password', payload));
    }
  },

  getLeaveCategories: async () => {
    const res = await liveRequest(() => apiClient.get('v1/leave-categories'));
    return asArray(res.data)
      .map(camelObject)
      .filter((r) => r.isActive !== false && String(r.status || '').toLowerCase() !== 'inactive')
      .map((r) => ({
        ...r,
        id: String(r.leaveCategoryId ?? r.id ?? ''),
        name: r.categoryName || r.name || 'Leave',
      }));
  },

  getMyLeaves: async (staffId) => {
    const res = await liveRequest(() =>
      apiClient.get(
        staffId ? 'v1/staff-attendance/leave' : 'v1/staff-attendance/leave/my-history',
        { params: staffId ? { staffId } : {} }
      )
    );
    const list = asArray(res.data).map(camelObject);
    const scoped = staffId
      ? list.filter((r) => !r.staffId || String(r.staffId) === String(staffId))
      : list;
    const typeMap = {
      1: 'Casual Leave',
      2: 'Sick Leave',
      3: 'Earned Leave',
      4: 'Maternity Leave',
      5: 'Other',
    };
    const statusMap = { 1: 'Pending', 2: 'Approved', 3: 'Rejected' };
    return scoped.map((r) => ({
      ...r,
      id: String(r.staffLeaveRequestId ?? r.id ?? ''),
      type: r.leaveCategoryName || typeMap[r.leaveType] || r.leaveType || 'Leave',
      fromDate: String(r.startDate || '').slice(0, 10),
      toDate: String(r.endDate || '').slice(0, 10),
      days: Number(r.totalDays || 0),
      reason: r.reason || '',
      status: statusMap[r.status] || r.status || 'Pending',
    }));
  },

  getLeaveBalance: async (staffId) => {
    if (!staffId) return null;
    const res = await liveRequest(() =>
      apiClient.get(`v1/staff-attendance/leave/history/staff/${encodeURIComponent(staffId)}`)
    );
    const data = camelObject(res.data);
    return data.balance ? camelObject(data.balance) : data;
  },

  applyLeave: async ({ staffId, categoryId, categoryName, startDate, endDate, reason }) => {
    const leaveTypeCode =
      {
        'Casual Leave': 1,
        'Sick Leave': 2,
        'Earned Leave': 3,
        'Maternity Leave': 4,
      }[categoryName] || 5;
    return liveRequest(() =>
      apiClient.post('v1/staff-attendance/leave', {
        staffId: staffId ? Number(staffId) : undefined,
        leaveCategoryId: Number(categoryId),
        leaveType: leaveTypeCode,
        startDate,
        endDate,
        reason: String(reason || '').trim(),
      })
    );
  },

  getMyPayslips: async (staffId, employeeCode) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/Payroll/payslips', {
        params: employeeCode ? { search: employeeCode } : {},
      })
    );
    const list = asArray(res.data).map(camelObject);
    const scoped = staffId
      ? list.filter((r) => !r.staffId || String(r.staffId) === String(staffId))
      : list;
    return scoped
      .map((r) => ({
        ...r,
        id: String(r.payslipId ?? r.id ?? ''),
        month: Number(r.payrollMonth || r.month || 1),
        year: Number(r.payrollYear || r.year || new Date().getFullYear()),
        status: r.payslipStatus || r.status || 'Generated',
        gross: Number(r.grossSalary ?? 0),
        totalDeductions: Number(r.totalDeductions ?? 0),
        net: Number(r.netSalary ?? 0),
        earnings: [
          ['Basic Pay', r.basicPay],
          ['House Rent Allowance', r.hra],
          ['Dearness Allowance', r.da],
          ['Conveyance Allowance', r.conveyanceAllowance],
          ['Medical Allowance', r.medicalAllowance],
          ['Other Allowance', r.otherAllowance],
        ],
        deductions: [
          ['Provident Fund', r.pf],
          ['Professional Tax', r.professionalTax],
          ['TDS', r.tds],
          ['ESI', r.esi],
          ['Insurance / Other', r.insuranceOtherDeduction],
        ],
      }))
      .sort((a, b) => b.year - a.year || b.month - a.month);
  },

  getPayslipById: async (id) => {
    const res = await liveRequest(() =>
      apiClient.get(`v1/Payroll/payslips/${encodeURIComponent(id)}`)
    );
    const r = camelObject(res.data);
    return {
      ...r,
      id: String(r.payslipId ?? r.id ?? id),
      month: Number(r.payrollMonth || r.month || 1),
      year: Number(r.payrollYear || r.year || new Date().getFullYear()),
      gross: Number(r.grossSalary ?? 0),
      totalDeductions: Number(r.totalDeductions ?? 0),
      net: Number(r.netSalary ?? 0),
      earnings: [
        ['Basic Pay', r.basicPay],
        ['House Rent Allowance', r.hra],
        ['Dearness Allowance', r.da],
        ['Conveyance Allowance', r.conveyanceAllowance],
        ['Medical Allowance', r.medicalAllowance],
        ['Other Allowance', r.otherAllowance],
      ],
      deductions: [
        ['Provident Fund', r.pf],
        ['Professional Tax', r.professionalTax],
        ['TDS', r.tds],
        ['ESI', r.esi],
        ['Insurance / Other', r.insuranceOtherDeduction],
      ],
    };
  },
};

export default inventoryApi;
