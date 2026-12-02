import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { facultyApi } from '../services/facultyApi';
import { useAuth } from '../../../context/AuthContext';

const UNLOCKED_STATUSES = new Set(['completed', 'approved', 'active']);
const LOCKED_STATUSES = new Set([
  'pendinglink',
  'linksent',
  'inprogress',
  'draft',
  'needscorrection',
  'changes required',
  'onboarding discontinued',
  'submitted',
  'pendingapproval',
  'underverification',
]);

export function isFacultyPortalUnlocked(profileStatus, isOnboardedFlag = false) {
  const clean = String(profileStatus || '').trim().toLowerCase();
  if (UNLOCKED_STATUSES.has(clean)) return true;
  if (LOCKED_STATUSES.has(clean)) return false;
  return Boolean(isOnboardedFlag);
}

const hasVal = (v) => {
  if (v === null || v === undefined) return false;
  if (Array.isArray(v)) return v.length > 0;
  return String(v).trim().length > 0;
};

export function computeProfileCompletion(data) {
  if (!data) return 0;
  const checks = [
    hasVal(data.firstName),
    hasVal(data.lastName),
    hasVal(data.gender),
    hasVal(data.dob),
    hasVal(data.mobile),
    hasVal(data.email),
    hasVal(data.aadhaar) || hasVal(data.pan),
    hasVal(data.houseNumber) || hasVal(data.street),
    hasVal(data.city),
    hasVal(data.state),
    hasVal(data.pin),
    hasVal(data.bankName),
    hasVal(data.accountNumber),
    hasVal(data.ifsc),
    hasVal(data.emergencyContactName),
    hasVal(data.emergencyContactMobile),
    Array.isArray(data.documents) && data.documents.length > 0,
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
}

const FacultyContext = createContext(null);

export function FacultyProvider({ children }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [campuses, setCampuses] = useState([]);
  const [boards, setBoards] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [selectedCampus, setSelectedCampus] = useState(null);
  const [selectedBoard, setSelectedBoard] = useState(null);
  const [selectedAcademicYear, setSelectedAcademicYear] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);

  const staffId = profile?.staffId || profile?.id || user?.staffId || user?.id || null;

  const refreshFacultyContext = useCallback(async () => {
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        facultyApi.getProfile(user?.staffId || user?.id),
        facultyApi.getCampuses(),
        facultyApi.getBoards(),
        facultyApi.getAcademicYears(),
        facultyApi.getMyTodayStatus(),
        facultyApi.getNotifications(),
      ]);

      const profRes = results[0].status === 'fulfilled' ? results[0].value : null;
      const campRes = results[1].status === 'fulfilled' ? results[1].value : null;
      const boardRes = results[2].status === 'fulfilled' ? results[2].value : null;
      const yearRes = results[3].status === 'fulfilled' ? results[3].value : null;
      const todayRes = results[4].status === 'fulfilled' ? results[4].value : null;
      const notifRes = results[5].status === 'fulfilled' ? results[5].value : null;

      if (profRes?.data) setProfile(profRes.data);

      const campList = Array.isArray(campRes?.data) ? campRes.data : [];
      const boardList = Array.isArray(boardRes?.data) ? boardRes.data : [];
      const yearList = Array.isArray(yearRes?.data) ? yearRes.data : [];
      setCampuses(campList);
      setBoards(boardList);
      setAcademicYears(yearList);

      if (!selectedCampus && campList.length > 0) setSelectedCampus(campList[0]);
      if (!selectedBoard && boardList.length > 0) setSelectedBoard(boardList[0]);
      if (!selectedAcademicYear && yearList.length > 0) setSelectedAcademicYear(yearList[0]);

      if (todayRes?.data) setTodayAttendance(todayRes.data);

      const notifs = Array.isArray(notifRes?.data) ? notifRes.data : [];
      setUnreadNotifications(notifs.filter((n) => !n.isRead).length);
    } catch (err) {
      console.warn('FacultyContext refresh error:', err?.message || err);
    } finally {
      setLoading(false);
    }
  }, [user?.staffId, user?.id]);

  useEffect(() => {
    refreshFacultyContext();
  }, [refreshFacultyContext]);

  const isPortalUnlocked = useMemo(() => {
    const status = profile?.profileStatus ?? user?.profileStatus;
    const flag = profile?.isOnboarded === true || user?.isOnboarded === true;
    if (!status && profile?.isOnboarded === undefined && user?.isOnboarded === undefined) {
      return true;
    }
    return isFacultyPortalUnlocked(status, flag);
  }, [profile?.profileStatus, profile?.isOnboarded, user?.profileStatus, user?.isOnboarded]);

  const profileCompletionPct = useMemo(() => computeProfileCompletion(profile), [profile]);

  const value = useMemo(
    () => ({
      staffId,
      profile,
      setProfile,
      campuses,
      boards,
      academicYears,
      selectedCampus,
      setSelectedCampus,
      selectedBoard,
      setSelectedBoard,
      selectedAcademicYear,
      setSelectedAcademicYear,
      todayAttendance,
      setTodayAttendance,
      unreadNotifications,
      setUnreadNotifications,
      isPortalUnlocked,
      profileCompletionPct,
      loading,
      refreshFacultyContext,
    }),
    [
      staffId,
      profile,
      campuses,
      boards,
      academicYears,
      selectedCampus,
      selectedBoard,
      selectedAcademicYear,
      todayAttendance,
      unreadNotifications,
      isPortalUnlocked,
      profileCompletionPct,
      loading,
      refreshFacultyContext,
    ]
  );

  return <FacultyContext.Provider value={value}>{children}</FacultyContext.Provider>;
}

export function useFaculty() {
  const ctx = useContext(FacultyContext);
  if (!ctx) {
    throw new Error('useFaculty must be used within FacultyProvider');
  }
  return ctx;
}
