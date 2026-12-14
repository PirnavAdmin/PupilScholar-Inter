import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import superAdminMobileApi, { asArray } from '../services/superAdminMobileApi';

const SuperAdminContext = createContext({
  colleges: [],
  admins: [],
  users: [],
  plans: [],
  subscriptions: [],
  renewals: [],
  payments: [],
  activities: [],
  moduleMatrix: [],
  settings: { platformName: 'PIRNAV CMS', supportEmail: '', renewalDays: 30 },
  profile: null,
  dashboard: {},
  loading: false,
  error: '',
  pendingPaymentsCount: 0,
  expiringCount: 0,
  refreshPlatform: async () => {},
});

const normalizeList = (resValue, bootstrap, ...keys) => {
  if (Array.isArray(resValue) && resValue.length > 0) return resValue;
  if (bootstrap && typeof bootstrap === 'object') {
    for (const k of keys) {
      if (Array.isArray(bootstrap[k])) return bootstrap[k];
    }
  }
  return Array.isArray(resValue) ? resValue : [];
};

export function SuperAdminProvider({ children }) {
  const [state, setState] = useState({
    colleges: [],
    admins: [],
    users: [],
    plans: [],
    subscriptions: [],
    renewals: [],
    payments: [],
    activities: [],
    moduleMatrix: [],
    settings: { platformName: 'PIRNAV CMS', supportEmail: '', renewalDays: 30 },
    profile: null,
    dashboard: {},
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshPlatform = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [
        bootRes,
        dashRes,
        colRes,
        admRes,
        usrRes,
        planRes,
        subRes,
        renRes,
        payRes,
        modRes,
        audRes,
        setRes,
        profRes,
      ] = await Promise.allSettled([
        superAdminMobileApi.getBootstrap(),
        superAdminMobileApi.getDashboard(),
        superAdminMobileApi.getColleges(),
        superAdminMobileApi.getCollegeAdmins(),
        superAdminMobileApi.getGlobalUsers(),
        superAdminMobileApi.getPlans(),
        superAdminMobileApi.getSubscriptions(),
        superAdminMobileApi.getRenewals(30),
        superAdminMobileApi.getPaymentsAndInvoices(),
        superAdminMobileApi.getPlanModuleMatrix(),
        superAdminMobileApi.getAuditLogs(),
        superAdminMobileApi.getSettings(),
        superAdminMobileApi.getProfile(),
      ]);

      const boot = bootRes.status === 'fulfilled' ? bootRes.value.data || {} : {};
      const okCount = [bootRes, dashRes, colRes, planRes, subRes].filter(
        (r) => r.status === 'fulfilled'
      ).length;
      if (okCount === 0) {
        setError(
          colRes.reason?.message ||
            dashRes.reason?.message ||
            'Unable to connect to Super Admin server.'
        );
      }

      const rawColleges = normalizeList(
        colRes.status === 'fulfilled' ? colRes.value : [],
        boot,
        'colleges'
      ).map((r) => ({
        ...r,
        id: String(r.id ?? r.collegeId ?? ''),
        collegeId: Number(r.collegeId ?? r.id ?? 0),
        name: r.name ?? r.collegeName ?? '--',
        code: r.code ?? r.collegeCode ?? '--',
        status: r.status ?? r.collegeStatus ?? 'Active',
        students: Number(r.students ?? r.totalStudents ?? 0),
        campuses: r.campuses ?? r.totalCampuses ?? r.campusesCount ?? '--',
        plan: r.plan ?? r.planName ?? '--',
        renewal: r.renewal ?? r.renewalDate ?? '--',
      }));

      const rawPlans = normalizeList(
        planRes.status === 'fulfilled' ? planRes.value : [],
        boot,
        'plans'
      ).map((p) => ({
        ...p,
        id: String(p.planId ?? p.id ?? p.name ?? ''),
        planId: Number(p.planId ?? p.id ?? 0),
        name: p.name ?? p.planName ?? 'Plan',
        monthlyPrice: Number(p.price ?? p.monthlyPrice ?? 0),
        maxUsers: Number(p.limit ?? p.accountLimit ?? p.maxUsers ?? 0),
        durationDays: Number(p.durationDays ?? 30),
        active: p.active !== false && String(p.status || '').toLowerCase() !== 'inactive',
        status:
          p.status ||
          (p.active === false ? 'Inactive' : 'Active'),
        modules: Array.isArray(p.modules) ? p.modules : [],
      }));

      const modMatrix =
        modRes.status === 'fulfilled' ? modRes.value || [] : asArray(boot.modules);

      // Attach enabled module names onto each plan when matrix is returned
      const matrixRows = modMatrix.flatMap((row) =>
        Array.isArray(row.modules)
          ? row.modules.map((m) =>
              typeof m === 'string'
                ? { planId: row.planId ?? row.id, moduleName: m, isEnabled: true }
                : { ...m, planId: m.planId ?? row.planId ?? row.id }
            )
          : [row]
      );

      const plansWithModules = rawPlans.map((pl) => {
        const matched = matrixRows.filter(
          (row) => String(row.planId ?? row.subscriptionPlanId) === String(pl.planId || pl.id)
        );
        if (!matched.length) return pl;
        return {
          ...pl,
          modules: matched
            .filter((row) => row.isEnabled !== false && row.enabled !== false)
            .map((row) => row.moduleName ?? row.module)
            .filter(Boolean),
        };
      });

      const rawAdmins = normalizeList(
        admRes.status === 'fulfilled' ? admRes.value : [],
        boot,
        'collegeAdmins',
        'admins'
      );
      const rawUsers = normalizeList(
        usrRes.status === 'fulfilled' ? usrRes.value : [],
        boot,
        'users',
        'globalUsers'
      );

      setState({
        colleges: rawColleges,
        admins: rawAdmins,
        users: rawUsers.length ? rawUsers : rawAdmins,
        plans: plansWithModules,
        subscriptions: normalizeList(
          subRes.status === 'fulfilled' ? subRes.value : [],
          boot,
          'subscriptions'
        ),
        renewals: renRes.status === 'fulfilled' ? renRes.value || [] : [],
        payments: normalizeList(
          payRes.status === 'fulfilled' ? payRes.value : [],
          boot,
          'payments',
          'invoices'
        ),
        activities: normalizeList(
          audRes.status === 'fulfilled' ? audRes.value : [],
          boot,
          'activities',
          'auditLogs'
        ),
        moduleMatrix: modMatrix,
        settings:
          setRes.status === 'fulfilled'
            ? { platformName: 'PIRNAV CMS', supportEmail: '', renewalDays: 30, ...setRes.value }
            : { platformName: 'PIRNAV CMS', supportEmail: '', renewalDays: 30 },
        profile: profRes.status === 'fulfilled' ? profRes.value : null,
        dashboard:
          dashRes.status === 'fulfilled' ? dashRes.value.data || {} : boot.dashboard || {},
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPlatform();
  }, [refreshPlatform]);

  const pendingPaymentsCount = useMemo(
    () =>
      state.payments.filter((p) =>
        ['pending', 'unverified', 'submitted'].includes(String(p.status || '').toLowerCase())
      ).length,
    [state.payments]
  );

  const expiringCount = state.renewals.length;

  return (
    <SuperAdminContext.Provider
      value={{
        ...state,
        loading,
        error,
        pendingPaymentsCount,
        expiringCount,
        refreshPlatform,
      }}
    >
      {children}
    </SuperAdminContext.Provider>
  );
}

export function useSuperAdmin() {
  return useContext(SuperAdminContext);
}
