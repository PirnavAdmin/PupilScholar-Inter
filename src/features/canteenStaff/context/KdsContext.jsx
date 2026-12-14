import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from '../../../context/AuthContext';
import kdsApi from '../services/kdsApi';

const KdsContext = createContext({
  assignedOutlet: null,
  assignedOutletId: null,
  outletLoading: false,
  outletError: '',
  activeKdsCount: 0,
  readyPickupCount: 0,
  setKdsCounts: () => {},
  refreshAssignedOutlet: async () => null,
});

export function KdsProvider({ children }) {
  const { user } = useAuth();
  const [assignedOutlet, setAssignedOutlet] = useState(null);
  const [outletLoading, setOutletLoading] = useState(true);
  const [outletError, setOutletError] = useState('');
  const [activeKdsCount, setActiveKdsCount] = useState(0);
  const [readyPickupCount, setReadyPickupCount] = useState(0);

  const refreshAssignedOutlet = useCallback(async () => {
    setOutletLoading(true);
    setOutletError('');
    try {
      const outlet = await kdsApi.getMyAssignedOutlet(user);
      if (!outlet || !outlet.outletId) {
        setAssignedOutlet(null);
        setOutletError('No canteen assigned yet. Contact Canteen Admin.');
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

  const setKdsCounts = useCallback(({ active = 0, ready = 0 }) => {
    setActiveKdsCount(Number(active) || 0);
    setReadyPickupCount(Number(ready) || 0);
  }, []);

  const assignedOutletId = useMemo(
    () => (assignedOutlet?.outletId ? String(assignedOutlet.outletId) : null),
    [assignedOutlet]
  );

  return (
    <KdsContext.Provider
      value={{
        assignedOutlet,
        assignedOutletId,
        outletLoading,
        outletError,
        activeKdsCount,
        readyPickupCount,
        setKdsCounts,
        refreshAssignedOutlet,
      }}
    >
      {children}
    </KdsContext.Provider>
  );
}

export function useKds() {
  return useContext(KdsContext);
}
