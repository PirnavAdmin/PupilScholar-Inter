import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { parentApi } from '../services/parentApi';

const ParentContext = createContext({
  childrenList: [],
  activeChild: null,
  activeChildId: null,
  loading: false,
  selectChild: () => {},
  refreshChildren: async () => {},
});

export function ParentProvider({ children }) {
  const [childrenList, setChildrenList] = useState([]);
  const [activeChildId, setActiveChildId] = useState(null);
  const [loading, setLoading] = useState(false);

  const refreshChildren = useCallback(async () => {
    setLoading(true);
    try {
      const res = await parentApi.getMyChildren();
      const list = Array.isArray(res.data) ? res.data : [];
      setChildrenList(list);
      if (list.length > 0) {
        setActiveChildId((prevId) => {
          const exists = list.some(
            (c) => String(c.studentId || c.id) === String(prevId)
          );
          return exists ? prevId : list[0].studentId || list[0].id;
        });
      }
    } catch (err) {
      console.warn('Could not load parent children:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshChildren();
  }, [refreshChildren]);

  const activeChild =
    childrenList.find(
      (c) => String(c.studentId || c.id) === String(activeChildId)
    ) || childrenList[0] || null;

  const selectChild = useCallback((studentId) => {
    setActiveChildId(studentId);
  }, []);

  return (
    <ParentContext.Provider
      value={{
        childrenList,
        activeChild,
        activeChildId: activeChild?.studentId || activeChild?.id || null,
        loading,
        selectChild,
        refreshChildren,
      }}
    >
      {children}
    </ParentContext.Provider>
  );
}

export function useParent() {
  return useContext(ParentContext);
}
