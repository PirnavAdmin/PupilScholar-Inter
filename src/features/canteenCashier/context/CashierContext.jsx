import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from '../../../context/AuthContext';
import cashierApi from '../services/cashierApi';

const CashierContext = createContext({
  assignedOutlet: null,
  assignedOutletId: null,
  outletLoading: false,
  outletError: '',
  pendingOrdersCount: 0,
  placedOrdersCount: 0,
  setOrderCounts: () => {},
  refreshAssignedOutlet: async () => null,
});

export function CashierProvider({ children }) {
  const { user } = useAuth();
  const [assignedOutlet, setAssignedOutlet] = useState(null);
  const [outletLoading, setOutletLoading] = useState(true);
  const [outletError, setOutletError] = useState('');
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [placedOrdersCount, setPlacedOrdersCount] = useState(0);

  const refreshAssignedOutlet = useCallback(async () => {
    setOutletLoading(true);
    setOutletError('');
    try {
      const outlet = await cashierApi.getMyAssignedOutlet(user);
      if (!outlet || !outlet.outletId) {
        setAssignedOutlet(null);
        setOutletError('No canteen outlet is assigned to your cashier account.');
        return null;
      }
      setAssignedOutlet(outlet);
      return outlet;
    } catch (err) {
      setOutletError(err?.message || 'Unable to load assigned canteen outlet.');
      return null;
    } finally {
      setOutletLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshAssignedOutlet();
  }, [refreshAssignedOutlet]);

  const setOrderCounts = useCallback(({ active = 0, placed = 0 }) => {
    setPendingOrdersCount(Number(active) || 0);
    setPlacedOrdersCount(Number(placed) || 0);
  }, []);

  const assignedOutletId = useMemo(
    () => (assignedOutlet?.outletId ? String(assignedOutlet.outletId) : null),
    [assignedOutlet]
  );

  return (
    <CashierContext.Provider
      value={{
        assignedOutlet,
        assignedOutletId,
        outletLoading,
        outletError,
        pendingOrdersCount,
        placedOrdersCount,
        setOrderCounts,
        refreshAssignedOutlet,
      }}
    >
      {children}
    </CashierContext.Provider>
  );
}

export function useCashier() {
  return useContext(CashierContext);
}
