import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import inventoryApi from '../services/inventoryApi';

const InventoryContext = createContext({
  items: [],
  categories: [],
  suppliers: [],
  movements: [],
  orders: [],
  activities: [],
  dashboardKpis: {},
  profile: null,
  readAlertIds: [],
  unreadAlertsCount: 0,
  loading: false,
  error: '',
  refreshInventory: async () => {},
  markAlertRead: () => {},
  markAllAlertsRead: () => {},
});

export function InventoryProvider({ children }) {
  const { user } = useAuth();
  const [store, setStore] = useState({
    items: [],
    categories: [],
    suppliers: [],
    movements: [],
    orders: [],
    activities: [],
    dashboardKpis: {},
  });
  const [profile, setProfile] = useState(null);
  const [readAlertIds, setReadAlertIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const staffId = user?.staffId || user?.id;
      const [storeData, profRes] = await Promise.allSettled([
        inventoryApi.loadAllStoreData(),
        inventoryApi.getStaffProfile(staffId),
      ]);

      if (storeData.status === 'fulfilled') {
        setStore(storeData.value);
      } else {
        setError(storeData.reason?.message || 'Unable to load Inventory server records.');
      }

      if (profRes.status === 'fulfilled') {
        setProfile(profRes.value);
      }
    } catch (err) {
      setError(err?.message || 'Failed to sync inventory data.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  const markAlertRead = useCallback((id) => {
    setReadAlertIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const markAllAlertsRead = useCallback(() => {
    const lowIds = (store.items || [])
      .filter((i) => i.status === 'Active' && i.quantity < i.minStock)
      .map((i) => `item-${i.id}`);
    const orderIds = (store.orders || [])
      .filter((o) => String(o.status || '').toLowerCase() === 'pending')
      .map((o) => `order-${o.id}`);
    setReadAlertIds(Array.from(new Set([...lowIds, ...orderIds])));
  }, [store.items, store.orders]);

  const unreadAlertsCount = useMemo(() => {
    const lowCount = (store.items || []).filter(
      (i) =>
        i.status === 'Active' &&
        i.quantity < i.minStock &&
        !readAlertIds.includes(`item-${i.id}`)
    ).length;
    const orderCount = (store.orders || []).filter(
      (o) =>
        String(o.status || '').toLowerCase() === 'pending' &&
        !readAlertIds.includes(`order-${o.id}`)
    ).length;
    return lowCount + orderCount;
  }, [store.items, store.orders, readAlertIds]);

  return (
    <InventoryContext.Provider
      value={{
        ...store,
        profile,
        readAlertIds,
        unreadAlertsCount,
        loading,
        error,
        refreshInventory,
        markAlertRead,
        markAllAlertsRead,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}

export function useInventory() {
  return useContext(InventoryContext);
}
