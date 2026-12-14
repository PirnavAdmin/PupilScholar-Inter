import React, { createContext, useCallback, useContext, useState } from 'react';
import canteenManagerApi from '../services/canteenManagerApi';

const CanteenManagerContext = createContext({
  outlets: [],
  selectedOutletId: 'ALL',
  setSelectedOutletId: () => {},
  pendingOrdersCount: 0,
  refreshOutlets: async () => {},
});

export function CanteenManagerProvider({ children }) {
  const [outlets, setOutlets] = useState([]);
  const [selectedOutletId, setSelectedOutletId] = useState('ALL');
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);

  const refreshOutlets = useCallback(async () => {
    const [oRes, ordRes] = await Promise.allSettled([
      canteenManagerApi.getOutlets(),
      canteenManagerApi.getOrders(),
    ]);
    if (oRes.status === 'fulfilled') setOutlets(oRes.value);
    if (ordRes.status === 'fulfilled') {
      const pending = (ordRes.value || []).filter((o) =>
        ['placed', 'accepted', 'preparing'].includes(
          String(o?.status || '').toLowerCase()
        )
      ).length;
      setPendingOrdersCount(pending);
    }
  }, []);

  return (
    <CanteenManagerContext.Provider
      value={{
        outlets,
        selectedOutletId,
        setSelectedOutletId,
        pendingOrdersCount,
        refreshOutlets,
      }}
    >
      {children}
    </CanteenManagerContext.Provider>
  );
}

export function useCanteenManager() {
  return useContext(CanteenManagerContext);
}
