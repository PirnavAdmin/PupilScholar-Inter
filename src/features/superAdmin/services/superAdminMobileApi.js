import apiClient, { unwrapApiData } from '../../../services/api';
import { asArray } from '../../canteenManager/services/canteenManagerApi';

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

function asRecord(val, ...keys) {
  const data = unwrapApiData(val);
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  for (const key of keys) {
    if (data[key] && typeof data[key] === 'object' && !Array.isArray(data[key])) {
      return data[key];
    }
  }
  return data;
}

export const superAdminMobileApi = {
  // 0 & 1. Bootstrap & Dashboard
  getBootstrap: () => liveRequest(() => apiClient.get('v1/super-admin/bootstrap')),
  getDashboard: () => liveRequest(() => apiClient.get('v1/super-admin/dashboard')),

  // 2. Colleges
  getColleges: async (params = {}) => {
    const res = await liveRequest(() => apiClient.get('v1/super-admin/colleges', { params }));
    return asArray(res.data);
  },
  createCollege: (payload) =>
    liveRequest(() => apiClient.post('v1/super-admin/colleges', payload)),
  updateCollege: (id, payload) =>
    liveRequest(() => apiClient.put(`v1/super-admin/colleges/${encodeURIComponent(id)}`, payload)),
  updateCollegeStatus: (id, status) =>
    liveRequest(() =>
      apiClient.patch(`v1/super-admin/colleges/${encodeURIComponent(id)}/status`, { status })
    ),

  // 3. College Admins & Global Users
  getCollegeAdmins: async (collegeId) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/super-admin/college-admins', {
        params: collegeId ? { collegeId } : {},
      })
    );
    return asArray(res.data);
  },
  createCollegeAdmin: (payload) =>
    liveRequest(() => apiClient.post('v1/super-admin/college-admins', payload)),
  updateCollegeAdmin: (id, payload) =>
    liveRequest(() =>
      apiClient.put(`v1/super-admin/college-admins/${encodeURIComponent(id)}`, payload)
    ),
  resendCollegeAdminCredentials: (id) =>
    liveRequest(() =>
      apiClient.post(`v1/super-admin/college-admins/${encodeURIComponent(id)}/resend-credentials`)
    ),
  getGlobalUsers: async (params = {}) => {
    const res = await liveRequest(() => apiClient.get('v1/super-admin/global-users', { params }));
    return asArray(res.data);
  },
  updateUserStatus: (id, status) =>
    liveRequest(() =>
      apiClient.patch(`v1/super-admin/global-users/${encodeURIComponent(id)}/status`, { status })
    ),
  resetUserPassword: (id, newPassword) =>
    liveRequest(() =>
      apiClient.post(`v1/super-admin/global-users/${encodeURIComponent(id)}/reset-password`, {
        newPassword,
      })
    ),

  // 4. Plans, Subscriptions, Account Usage & Renewals
  getPlans: async () => {
    const res = await liveRequest(() => apiClient.get('v1/super-admin/plans'));
    return asArray(res.data);
  },
  savePlan: (payload, planId = null) =>
    liveRequest(() =>
      apiClient.post('v1/super-admin/plans', payload, {
        params: planId ? { planId } : {},
      })
    ),
  updatePlanStatus: (id, status) =>
    liveRequest(() =>
      apiClient.patch(`v1/super-admin/plans/${encodeURIComponent(id)}/status`, { status })
    ),
  getSubscriptions: async () => {
    const res = await liveRequest(() => apiClient.get('v1/super-admin/subscriptions'));
    return asArray(res.data);
  },
  changeCollegePlan: (collegeId, planName) =>
    liveRequest(() =>
      apiClient.post(`v1/super-admin/colleges/${encodeURIComponent(collegeId)}/subscription/change`, {
        planName,
      })
    ),
  renewCollegeSubscription: (collegeId, extensionDays = 30) =>
    liveRequest(() =>
      apiClient.post(
        `v1/super-admin/colleges/${encodeURIComponent(collegeId)}/subscription/renew?extensionDays=${extensionDays}`
      )
    ),
  cancelCollegeSubscription: (collegeId) =>
    liveRequest(() =>
      apiClient.post(`v1/super-admin/colleges/${encodeURIComponent(collegeId)}/subscription/cancel`)
    ),
  getAccountUsage: async () => {
    const res = await liveRequest(() => apiClient.get('v1/super-admin/account-usage'));
    return asArray(res.data);
  },
  getRenewals: async (daysThreshold = 30) => {
    const res = await liveRequest(() =>
      apiClient.get('v1/super-admin/renewals', { params: { daysThreshold } })
    );
    return asArray(res.data);
  },

  // 5. Payments & Invoices
  getPaymentsAndInvoices: async () => {
    const res = await liveRequest(() => apiClient.get('v1/super-admin/payments-invoices'));
    return asArray(res.data);
  },
  verifyPayment: (paymentId) =>
    liveRequest(() =>
      apiClient.post(`v1/super-admin/payments/${encodeURIComponent(paymentId)}/verify`)
    ),

  // 6. Module Management Matrix
  getPlanModuleMatrix: async () => {
    const res = await liveRequest(() => apiClient.get('v1/super-admin/modules'));
    return asArray(res.data);
  },
  updatePlanModule: (planId, moduleName, isEnabled) =>
    liveRequest(() =>
      apiClient.put('v1/super-admin/modules', { planId, moduleName, isEnabled })
    ),

  // 7. Audit Logs, Settings & Profile
  getAuditLogs: async (params = {}) => {
    const res = await liveRequest(() => apiClient.get('v1/super-admin/audit-logs', { params }));
    return asArray(res.data);
  },
  getSettings: async () => {
    const res = await liveRequest(() => apiClient.get('v1/super-admin/settings'));
    return asRecord(res.data, 'settings');
  },
  updateSettings: (settings) =>
    liveRequest(() => apiClient.put('v1/super-admin/settings', settings)),
  getProfile: async () => {
    const res = await liveRequest(() => apiClient.get('v1/super-admin/profile'));
    return asRecord(res.data, 'profile');
  },
  changePassword: (currentPassword, newPassword) =>
    liveRequest(() =>
      apiClient.post('v1/super-admin/change-password', { currentPassword, newPassword })
    ),

  // 8. Enquiries (Platform Leads & Demo Requests)
  listEnquiries: async (params = {}) => {
    const res = await liveRequest(() => apiClient.get('v1/enquiries', { params }));
    return asArray(res.data);
  },
  getEnquiryStats: async (params = {}) => {
    const res = await liveRequest(() => apiClient.get('v1/enquiries/stats', { params }));
    return asRecord(res.data);
  },
  takeChargeEnquiry: (id, payload = {}) =>
    liveRequest(() => apiClient.post(`v1/enquiries/${encodeURIComponent(id)}/take-charge`, payload)),
  updateEnquiryStatus: (id, payload) =>
    liveRequest(() => apiClient.put(`v1/enquiries/${encodeURIComponent(id)}/status`, payload)),
  getEnquiryHistory: async (id) => {
    const res = await liveRequest(() => apiClient.get(`v1/enquiries/${encodeURIComponent(id)}/history`));
    return asArray(res.data);
  },

  // 9. Landing Page Config
  getLandingConfig: async () => {
    try {
      const res = await liveRequest(() => apiClient.get('v1/landing-page-config'));
      return asRecord(res.data);
    } catch {
      const res = await liveRequest(() => apiClient.get('v1/landing-page/config'));
      return asRecord(res.data);
    }
  },
  saveLandingConfig: async (payload) => {
    const res = await liveRequest(() => apiClient.put('v1/landing-page-config', payload));
    try {
      await apiClient.put('v1/landing-page/config', payload);
    } catch {
      // Primary platform config already saved
    }
    return res.data;
  },
};

export { asArray, asRecord };
export default superAdminMobileApi;
