import React, { createContext, useCallback, useContext, useState } from 'react';
import wardenApi, { asArray } from '../services/wardenApi';

const WardenContext = createContext({
  blocks: [],
  dashboard: null,
  pendingOutpassesCount: 0,
  unreadNotifications: 0,
  loading: false,
  refreshWardenContext: async () => {},
});

export function WardenProvider({ children }) {
  const [blocks, setBlocks] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [pendingOutpassesCount, setPendingOutpassesCount] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(false);

  const refreshWardenContext = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, blockRes, outpassRes, notifRes] = await Promise.allSettled([
        wardenApi.getDashboard(),
        wardenApi.getBlocks(),
        wardenApi.getOutpasses(),
        wardenApi.getNotifications(),
      ]);

      if (dashRes.status === 'fulfilled') setDashboard(dashRes.value.data || null);
      if (blockRes.status === 'fulfilled') setBlocks(asArray(blockRes.value.data));
      if (outpassRes.status === 'fulfilled') {
        const list = asArray(outpassRes.value.data);
        setPendingOutpassesCount(
          list.filter((o) => String(o?.status || '').toLowerCase() === 'pending').length
        );
      }
      if (notifRes.status === 'fulfilled') {
        setUnreadNotifications(Number(notifRes.value?.unreadCount || 0));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <WardenContext.Provider
      value={{
        blocks,
        dashboard,
        pendingOutpassesCount,
        unreadNotifications,
        loading,
        refreshWardenContext,
      }}
    >
      {children}
    </WardenContext.Provider>
  );
}

export function useWarden() {
  return useContext(WardenContext);
}
