import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { nonTeachingApi } from '../services/nonTeachingApi';
import { useAuth } from '../../../context/AuthContext';

const NonTeachingContext = createContext(null);

export function NonTeachingProvider({ children }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [campuses, setCampuses] = useState([]);
  const [selectedCampus, setSelectedCampus] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);

  const staffId = profile?.staffId || profile?.id || user?.staffId || user?.id || null;

  const refreshContext = useCallback(async () => {
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        nonTeachingApi.getProfile(),
        nonTeachingApi.getCampuses(),
        nonTeachingApi.getTodayStatus(),
        nonTeachingApi.getNotifications(),
      ]);

      const profRes = results[0].status === 'fulfilled' ? results[0].value : null;
      const campRes = results[1].status === 'fulfilled' ? results[1].value : null;
      const todayRes = results[2].status === 'fulfilled' ? results[2].value : null;
      const notifRes = results[3].status === 'fulfilled' ? results[3].value : null;

      if (profRes?.data) setProfile(profRes.data);
      const rawCamp = campRes?.data;
      const campList = Array.isArray(rawCamp)
        ? rawCamp
        : Array.isArray(rawCamp?.items)
        ? rawCamp.items
        : [];
      setCampuses(campList);
      if (campList.length > 0) {
        setSelectedCampus((prev) => prev || campList[0]);
      }
      if (todayRes?.data) setTodayAttendance(todayRes.data);
      const notifs = Array.isArray(notifRes?.data) ? notifRes.data : [];
      setUnreadNotifications(notifs.filter((n) => !n.isRead).length);
    } catch (err) {
      console.warn('NonTeachingContext refresh error:', err?.message || err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshContext();
  }, [refreshContext]);

  const value = useMemo(
    () => ({
      staffId,
      profile,
      setProfile,
      campuses,
      selectedCampus,
      setSelectedCampus,
      todayAttendance,
      setTodayAttendance,
      unreadNotifications,
      setUnreadNotifications,
      loading,
      refreshContext,
    }),
    [
      staffId,
      profile,
      campuses,
      selectedCampus,
      todayAttendance,
      unreadNotifications,
      loading,
      refreshContext,
    ]
  );

  return (
    <NonTeachingContext.Provider value={value}>
      {children}
    </NonTeachingContext.Provider>
  );
}

export function useNonTeaching() {
  const ctx = useContext(NonTeachingContext);
  if (!ctx) {
    throw new Error('useNonTeaching must be used within NonTeachingProvider');
  }
  return ctx;
}
