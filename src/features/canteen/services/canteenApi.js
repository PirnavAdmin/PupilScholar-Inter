import apiClient, { resolveMediaUrl, unwrapApiData } from '../../../services/api';

function unwrapList(payload) {
  const unwrapped = unwrapApiData(payload);
  if (Array.isArray(unwrapped)) return unwrapped;
  if (unwrapped && Array.isArray(unwrapped.items)) return unwrapped.items;
  if (unwrapped && Array.isArray(unwrapped.data)) return unwrapped.data;
  if (unwrapped && Array.isArray(unwrapped.records)) return unwrapped.records;
  return [];
}

export function normalizeMenuItem(item, index = 0) {
  const id = item?.id ?? item?.menuItemId ?? index + 1;
  const numId = Number(id) || index + 1;
  const daily = item?.dailyCapacity ?? item?.DailyCapacity;
  const remaining = item?.remainingCapacity ?? item?.RemainingCapacity;
  const parsedDaily = daily !== undefined && daily !== null ? Number(daily) : 100;
  const parsedRemaining = remaining !== undefined && remaining !== null ? Number(remaining) : parsedDaily;
  const rawAvailability = String(item?.availability || item?.Availability || 'Available');
  const isSoldOut = parsedRemaining <= 0 || rawAvailability.toLowerCase() === 'soldout';

  return {
    ...item,
    id,
    menuItemId: item?.menuItemId ?? id,
    code: item?.code || `FMC-${String(numId).padStart(2, '0')}`,
    name: item?.name || 'Canteen Item',
    description: item?.description || '',
    price: Number(item?.price || 0),
    category:
      typeof item?.category === 'object'
        ? item?.category?.name || item?.category?.id || 'General'
        : item?.category || item?.categoryName || 'General',
    categoryId:
      item?.categoryId ??
      (typeof item?.category === 'object' ? item?.category?.id : null),
    outletId: item?.outletId || item?.canteenId || item?.canteen?.id || 1,
    outletName:
      item?.outletName ||
      item?.canteenName ||
      item?.canteen?.name ||
      'Main Canteen',
    imageUrl: resolveMediaUrl(item?.imageUrl || item?.imagePath || ''),
    foodType: item?.foodType || 'Veg',
    status: item?.status || 'Active',
    isPublished: item?.isPublished !== false,
    availability: isSoldOut ? 'SoldOut' : rawAvailability,
    isSoldOut,
    remainingCapacity: parsedRemaining,
    dailyCapacity: parsedDaily,
    rating: Number(item?.rating || 4.5),
    servingSize: item?.servingSize || item?.ServingSize || '1 Serving',
    prepTime: item?.prepTime || item?.preparationTime || '10-15 min',
    variants: Array.isArray(item?.variants) ? item.variants : [],
  };
}

export function normalizeOrder(raw, index = 0) {
  const id = raw?.id ?? raw?.orderId ?? `ORD-${index + 1}`;
  const items = Array.isArray(raw?.items)
    ? raw.items
    : Array.isArray(raw?.orderItems)
      ? raw.orderItems
      : [];
  return {
    ...raw,
    id,
    token: raw?.token || raw?.tokenNumber || `#${id}`,
    status: raw?.status || 'Placed',
    outletId: raw?.outletId || raw?.canteenId || 1,
    outletName: raw?.outletName || raw?.canteenName || 'Campus Canteen',
    orderType: raw?.orderType || 'Takeaway',
    paymentMethod: raw?.paymentMethod || 'Campus Wallet',
    paymentStatus: raw?.paymentStatus || 'Pending',
    totalAmount: Number(raw?.totalAmount ?? raw?.amount ?? 0),
    packagingFee: Number(raw?.packagingFee ?? 0),
    notes: raw?.notes || raw?.cookingNotes || '',
    cancellationReason: raw?.cancellationReason || '',
    counterNumber: raw?.counterNumber || raw?.counter || 'Counter 01',
    orderDate: raw?.orderDate || raw?.createdAt || raw?.CreatedAt || null,
    items: items.map((it, idx) => ({
      id: it?.id ?? it?.menuItemId ?? idx,
      name: it?.name || it?.itemName || it?.menuItemName || 'Item',
      quantity: Number(it?.quantity || 1),
      price: Number(it?.price || it?.unitPrice || 0),
      variantName: it?.variantName || it?.variant || '',
    })),
    customer: {
      userId: raw?.userId || raw?.customer?.userId,
      name: raw?.customerName || raw?.customer?.name || '',
      email: raw?.email || raw?.customerEmail || raw?.customer?.email || '',
      rollNo: raw?.rollNo || raw?.customer?.rollNo || '',
    },
  };
}

export function isOrderCancelEligible(status) {
  const norm = String(status || '').trim().toLowerCase();
  return norm === 'placed' || norm === 'accepted' || norm === 'pending';
}

export function filterOrdersForUser(orders, user) {
  if (!Array.isArray(orders)) return [];
  if (!user) return orders;
  const uId = user.userId ?? user.id;
  const uEmail = String(user.email || '').trim().toLowerCase();
  const uName = String(user.fullName || user.name || user.username || '').trim().toLowerCase();
  const uIdent = String(
    user.rollNo ||
      user.facultyId ||
      user.employeeId ||
      user.employeeCode ||
      user.admissionNo ||
      user.studentId ||
      ''
  )
    .trim()
    .toLowerCase();

  return orders.filter((ord) => {
    const cUserId = ord?.customer?.userId ?? ord?.userId;
    if (uId && cUserId && String(uId) === String(cUserId)) return true;

    const cEmail = String(ord?.customer?.email || ord?.email || '').trim().toLowerCase();
    if (uEmail && cEmail && uEmail === cEmail) return true;

    const cIdent = String(ord?.customer?.rollNo || ord?.rollNo || '').trim().toLowerCase();
    if (uIdent && cIdent && uIdent === cIdent) return true;

    const cName = String(ord?.customer?.name || ord?.customerName || '').trim().toLowerCase();
    if (uName && cName && uName === cName) return true;

    return false;
  });
}

export function resolveCustomerRoleLabel(user) {
  const raw = String(user?.role || user?.roleCode || user?.userType || 'Student').toUpperCase();
  if (raw.includes('NON_TEACHING') || raw.includes('NONTEACHING')) return 'Staff';
  if (raw.includes('FACULTY') || raw.includes('TEACHER')) return 'Faculty';
  if (raw.includes('STAFF')) return 'Staff';
  return 'Student';
}

export function resolveCustomerIdentifier(user) {
  return (
    user?.rollNo ||
    user?.admissionNo ||
    user?.facultyId ||
    user?.employeeCode ||
    user?.employeeId ||
    user?.staffId ||
    user?.studentId ||
    ''
  );
}

export function buildUpiIntentUri({ vpa, merchantName, amount, note }) {
  const cleanVpa = encodeURIComponent(String(vpa || '').trim());
  const cleanName = encodeURIComponent(String(merchantName || 'Campus Canteen').trim());
  const cleanAmt = Number(amount || 0).toFixed(2);
  const cleanNote = encodeURIComponent(String(note || 'Campus Canteen Payment').trim());
  return `upi://pay?pa=${cleanVpa}&pn=${cleanName}&am=${cleanAmt}&cu=INR&tn=${cleanNote}`;
}

export const canteenApi = {
  getOutlets: async () => {
    const res = await apiClient.get('v1/canteen-outlets');
    return unwrapList(res.data).filter(
      (o) => !o?.status || String(o.status).toLowerCase() === 'active'
    );
  },

  getCategories: async () => {
    const res = await apiClient.get('v1/canteen-categories');
    return unwrapList(res.data).filter((c) => {
      const status = c?.status || (c?.isActive === false ? 'Inactive' : 'Active');
      return String(status).toLowerCase() === 'active';
    });
  },

  getMenuItems: async () => {
    const res = await apiClient.get('v1/canteen-menu');
    return unwrapList(res.data)
      .filter((it) => it && (!it.status || it.status === 'Active') && it.isPublished !== false)
      .map(normalizeMenuItem);
  },

  getSlots: async () => {
    const res = await apiClient.get('v1/canteen-slots');
    return unwrapList(res.data);
  },

  getPaymentConfig: async () => {
    const res = await apiClient.get('v1/canteen-payments/config');
    return unwrapApiData(res.data) || {};
  },

  getMyOrders: async (user) => {
    const res = await apiClient.get('v1/canteen-orders');
    const normalized = unwrapList(res.data).map(normalizeOrder);
    return filterOrdersForUser(normalized, user).sort((a, b) => {
      const tA = new Date(a.orderDate || 0).getTime() || 0;
      const tB = new Date(b.orderDate || 0).getTime() || 0;
      return tB - tA;
    });
  },

  createOrder: async ({
    outletId,
    items,
    orderType,
    packagingFee,
    totalAmount,
    notes,
    paymentMethod,
    upiRefId,
    walletBalance,
    user,
  }) => {
    const orderAmt = Number(totalAmount || 0);
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('Your cart is empty.');
    }
    if (orderAmt <= 0) {
      throw new Error('Order total must be greater than zero.');
    }

    let txnId = '';
    let finalPaymentStatus = 'Pending';
    let methodLabel = 'Campus Wallet';

    if (paymentMethod === 'WALLET') {
      methodLabel = 'Campus Wallet';
      const currentBal = Number(walletBalance ?? 0);
      if (currentBal < orderAmt) {
        throw new Error(
          `Insufficient Wallet Balance: Available Rs ${currentBal.toFixed(2)}, Order Total Rs ${orderAmt.toFixed(2)}.`
        );
      }
      txnId = `TXN-WAL-${Math.floor(100000 + Math.random() * 900000)}`;
      finalPaymentStatus = 'Paid';
    } else if (paymentMethod === 'UPI') {
      methodLabel = 'UPI Dynamic QR & VPA';
      const cleanUtr = String(upiRefId || '').trim();
      txnId = cleanUtr
        ? cleanUtr.startsWith('UTR-')
          ? cleanUtr
          : `UTR-${cleanUtr}`
        : `TXN-UPI-${Math.floor(100000 + Math.random() * 900000)}`;
      finalPaymentStatus = 'Pending Verification';
    } else if (paymentMethod === 'CASH') {
      methodLabel = 'Pay Cash at Counter Pickup';
      txnId = `CASH-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;
      finalPaymentStatus = 'Pending';
    } else {
      throw new Error(`Unsupported payment method: ${paymentMethod}`);
    }

    const numOutlet = Number(outletId || items[0]?.outletId || 1);
    const payload = {
      userId: user?.userId ?? user?.id ?? undefined,
      outletId: !Number.isNaN(numOutlet) && numOutlet > 0 ? numOutlet : 1,
      customerName: user?.fullName || user?.name || user?.username || 'Campus Diner',
      customerRole: resolveCustomerRoleLabel(user),
      rollNo: resolveCustomerIdentifier(user),
      department: user?.department || user?.departmentName || '',
      phone: user?.phoneNumber || user?.phone || user?.mobile || '',
      email: user?.email || '',
      paymentMethod: methodLabel,
      orderType: orderType || 'Takeaway',
      packagingFee: packagingFee !== undefined ? Number(packagingFee) : undefined,
      paymentStatus: finalPaymentStatus,
      transactionId: txnId,
      paymentReference: upiRefId ? String(upiRefId).trim() : undefined,
      items: items.map((it) => {
        const numMenuId = Number(it.menuItemId || it.id);
        return {
          menuItemId: !Number.isNaN(numMenuId) && numMenuId > 0 ? numMenuId : 1,
          quantity: Math.max(1, Number(it.quantity || 1)),
          variantName: it.variantName || undefined,
        };
      }),
      notes: String(notes || '').trim(),
    };

    const res = await apiClient.post('v1/canteen-orders', payload);
    return normalizeOrder(unwrapApiData(res.data));
  },

  cancelOrder: async (orderId, reason) => {
    const cleanReason = String(reason || '').trim();
    if (!cleanReason) {
      throw new Error('Please enter a cancellation reason.');
    }
    const res = await apiClient.post(`v1/canteen-orders/${orderId}/cancel`, {
      reason: cleanReason,
    });
    return normalizeOrder(unwrapApiData(res.data));
  },

  // Wallet Endpoints
  getMyWallet: async () => {
    const res = await apiClient.get('v1/canteen-wallets/me');
    return unwrapApiData(res.data) || {};
  },

  getMyTransactions: async ({ type, category, search, page = 1, pageSize = 20 } = {}) => {
    const params = { page, pageSize };
    if (type && type !== 'ALL') params.type = type;
    if (category && category !== 'ALL') params.category = category;
    if (search && search.trim()) params.search = search.trim();
    const res = await apiClient.get('v1/canteen-wallets/me/transactions', { params });
    const data = unwrapApiData(res.data);
    if (Array.isArray(data)) {
      return { items: data, totalCount: data.length };
    }
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      totalCount: Number(data?.totalCount || 0),
    };
  },

  getMyTopUpRequests: async () => {
    const res = await apiClient.get('v1/canteen-wallets/me/topups');
    return unwrapList(res.data);
  },

  submitTopUpRequest: async ({ amount, utrNumber, paymentMode = 'UPI', remarks = '' }) => {
    const formData = new FormData();
    formData.append('amount', String(amount));
    formData.append('utrNumber', String(utrNumber).trim());
    formData.append('paymentMode', paymentMode);
    if (remarks && String(remarks).trim()) {
      formData.append('remarks', String(remarks).trim());
    }
    const res = await apiClient.post('v1/canteen-wallets/me/topups', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return unwrapApiData(res.data);
  },

  searchTransferRecipients: async (query) => {
    const res = await apiClient.get('v1/canteen-wallets/transfer-recipients', {
      params: { query: String(query || '').trim() },
    });
    return unwrapList(res.data);
  },

  transferBalance: async ({ recipientIdentifier, amount, note }) => {
    const res = await apiClient.post('v1/canteen-wallets/me/transfer', {
      recipientIdentifier: String(recipientIdentifier || '').trim(),
      amount: Number(amount),
      note: String(note || '').trim() || undefined,
    });
    return unwrapApiData(res.data);
  },

  // Feedback Endpoints
  getMyFeedback: async (user) => {
    const res = await apiClient.get('v1/canteen-feedback');
    const list = unwrapList(res.data);
    if (!user) return list;
    const uEmail = String(user.email || '').trim().toLowerCase();
    const uName = String(user.fullName || user.name || '').trim().toLowerCase();
    return list.filter((f) => {
      const fEmail = String(f?.customerEmail || '').trim().toLowerCase();
      const fName = String(f?.customerName || '').trim().toLowerCase();
      return (uEmail && fEmail && uEmail === fEmail) || (uName && fName && uName === fName);
    });
  },

  submitFeedback: async ({
    outletId = 1,
    orderId,
    orderToken,
    rating = 5,
    tasteRating = 5,
    hygieneRating = 5,
    category = 'Food Quality & Taste',
    comment = '',
    user,
  }) => {
    const roleLabel = resolveCustomerRoleLabel(user);
    const dept = user?.department || user?.departmentName || 'Main Campus';
    const noteText = comment.trim()
      ? `${comment.trim()} [Taste: ${tasteRating}*, Hygiene: ${hygieneRating}*]`
      : `Overall ${rating}* [Taste: ${tasteRating}*, Hygiene: ${hygieneRating}*]`;

    const res = await apiClient.post('v1/canteen-feedback', {
      outletId: Number(outletId) > 0 ? Number(outletId) : 1,
      customerName: user?.fullName || user?.name || user?.username || 'Campus Diner',
      customerRole: `${roleLabel} (${dept})`,
      customerEmail: user?.email || 'user@campus.edu',
      orderId: orderId ? String(orderId) : 'General Feedback',
      orderToken: orderToken || '',
      rating: Number(rating),
      complaintCategory: category,
      comments: noteText,
    });
    return unwrapApiData(res.data);
  },
};

export default canteenApi;
