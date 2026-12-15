import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { facultyApi } from '../services/facultyApi';
import { useAuth } from '../../../context/AuthContext';
import { resolveMediaUrl } from '../../../services/api';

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

const extractList = (res, extraKeys = []) => {
  const d = res?.data;
  if (Array.isArray(d)) return d;
  if (d && typeof d === 'object') {
    for (const k of ['items', 'data', 'records', ...extraKeys]) {
      if (Array.isArray(d[k])) return d[k];
    }
  }
  return [];
};

const dedupList = (list, getKey) => {
  const seen = new Set();
  return list.filter((item, idx) => {
    const k = String(getKey(item) || idx).toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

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
  const [permissions, setPermissions] = useState([]);
  const [connectionError, setConnectionError] = useState(null);
  const [loading, setLoading] = useState(true);

  const staffId = profile?.staffId || profile?.id || user?.staffId || user?.id || null;

  const refreshFacultyContext = useCallback(async () => {
    setLoading(true);
    setConnectionError(null);
    try {
      const results = await Promise.allSettled([
        facultyApi.getProfile(user?.staffId || user?.id),
        facultyApi.getCampuses(),
        facultyApi.getBoards(),
        facultyApi.getAcademicYears(),
        facultyApi.getMyTodayStatus(),
        facultyApi.getNotifications({ page: 1, pageSize: 20 }),
        facultyApi.getUnreadNotificationCount(),
        facultyApi.getMyPermissions(),
      ]);

      const profRes = results[0].status === 'fulfilled' ? results[0].value : null;
      const campRes = results[1].status === 'fulfilled' ? results[1].value : null;
      const boardRes = results[2].status === 'fulfilled' ? results[2].value : null;
      const yearRes = results[3].status === 'fulfilled' ? results[3].value : null;
      const todayRes = results[4].status === 'fulfilled' ? results[4].value : null;
      const notifRes = results[5].status === 'fulfilled' ? results[5].value : null;
      const notifCountRes = results[6].status === 'fulfilled' ? results[6].value : null;
      const permRes = results[7].status === 'fulfilled' ? results[7].value : null;

      if (
        results[0].status === 'rejected' &&
        results[1].status === 'rejected' &&
        results[2].status === 'rejected'
      ) {
        const msg =
          results[0].reason?.message ||
          results[1].reason?.message ||
          'Unable to connect to server.';
        setConnectionError(msg);
      }

      if (profRes?.data) setProfile(profRes.data);

      const campList = dedupList(
        extractList(campRes, ['campuses']),
        (c) => c.campusId || c.id || c.campusCode || c.campusName || c.name
      ).filter((c) => c.isActive !== false && String(c.status || '').toLowerCase() !== 'inactive');

      const boardList = dedupList(
        extractList(boardRes, ['boards']),
        (b) => b.boardId || b.id || b.boardCode || b.boardName || b.name
      ).filter((b) => b.isActive !== false && b.status !== false);

      const yearList = dedupList(
        extractList(yearRes, ['academicYears']),
        (y) => y.academicYearId || y.id || `${y.boardId || ''}-${y.yearName || y.academicYearName || y.name}`
      ).filter((y) => y.isActive !== false && String(y.status || '').toLowerCase() !== 'inactive');

      const loadedProfile = profRes?.data || null;

      // Restrict campuses to ONLY those assigned to this faculty member
      let filteredCampuses = campList;
      if (Array.isArray(loadedProfile?.assignedCampuses) && loadedProfile.assignedCampuses.length > 0) {
        const idSet = new Set(loadedProfile.assignedCampuses.map((c) => String(c.id ?? c.campusId)).filter(Boolean));
        const matched = campList.filter((c) => idSet.has(String(c.id ?? c.campusId)));
        filteredCampuses =
          matched.length > 0
            ? matched
            : dedupList(loadedProfile.assignedCampuses, (c) => c.id ?? c.campusId);
      } else {
        const assignedCampIds =
          Array.isArray(loadedProfile?.assignedCampusIds) && loadedProfile.assignedCampusIds.length > 0
            ? loadedProfile.assignedCampusIds
            : Array.isArray(user?.assignedCampusIds) && user.assignedCampusIds.length > 0
            ? user.assignedCampusIds
            : loadedProfile?.campusId || user?.campusId
            ? [loadedProfile?.campusId ?? user?.campusId]
            : null;
        if (assignedCampIds) {
          const idSet = new Set(assignedCampIds.map(String));
          const matched = campList.filter((c) => idSet.has(String(c.id ?? c.campusId)));
          if (matched.length > 0) filteredCampuses = matched;
        }
      }

      // Restrict boards to ONLY those assigned to this faculty member
      let filteredBoards = boardList;
      if (Array.isArray(loadedProfile?.assignedBoards) && loadedProfile.assignedBoards.length > 0) {
        const idSet = new Set(loadedProfile.assignedBoards.map((b) => String(b.id ?? b.boardId)).filter(Boolean));
        const matched = boardList.filter((b) => idSet.has(String(b.id ?? b.boardId)));
        filteredBoards =
          matched.length > 0
            ? matched
            : dedupList(loadedProfile.assignedBoards, (b) => b.id ?? b.boardId);
      } else {
        const assignedBoardIds =
          Array.isArray(loadedProfile?.assignedBoardIds) && loadedProfile.assignedBoardIds.length > 0
            ? loadedProfile.assignedBoardIds
            : Array.isArray(user?.assignedBoardIds) && user.assignedBoardIds.length > 0
            ? user.assignedBoardIds
            : loadedProfile?.boardId || user?.boardId
            ? [loadedProfile?.boardId ?? user?.boardId]
            : null;
        if (assignedBoardIds) {
          const idSet = new Set(assignedBoardIds.map(String));
          const matched = boardList.filter((b) => idSet.has(String(b.id ?? b.boardId)));
          if (matched.length > 0) filteredBoards = matched;
        }
      }

      setCampuses(filteredCampuses);
      setBoards(filteredBoards);
      setAcademicYears(yearList);

      if (filteredCampuses.length > 0) {
        setSelectedCampus((prev) => {
          if (prev && filteredCampuses.some((c) => String(c.id ?? c.campusId) === String(prev.id ?? prev.campusId))) {
            return prev;
          }
          return filteredCampuses[0];
        });
      } else {
        setSelectedCampus(null);
      }

      if (filteredBoards.length > 0) {
        setSelectedBoard((prev) => {
          if (prev && filteredBoards.some((b) => String(b.id ?? b.boardId) === String(prev.id ?? prev.boardId))) {
            return prev;
          }
          return filteredBoards[0];
        });
      } else {
        setSelectedBoard(null);
      }

      if (todayRes?.data) setTodayAttendance(todayRes.data);

      const serverUnread = notifCountRes?.data?.unreadCount ?? notifCountRes?.data;
      if (typeof serverUnread === 'number') {
        setUnreadNotifications(serverUnread);
      } else if (typeof notifRes?.unreadCount === 'number') {
        setUnreadNotifications(notifRes.unreadCount);
      } else {
        const notifs = Array.isArray(notifRes?.data) ? notifRes.data : [];
        setUnreadNotifications(notifs.filter((n) => !n.isRead).length);
      }

      const rawPerms = permRes?.data?.permissions || permRes?.data || [];
      setPermissions(Array.isArray(rawPerms) ? rawPerms : []);
    } catch (err) {
      setConnectionError(err?.message || 'Unable to connect to server.');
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

  const photoUrl = useMemo(() => {
    const raw =
      profile?.photoPath ||
      profile?.photoUrl ||
      profile?.profilePictureUrl ||
      user?.photoUrl ||
      '';
    return raw ? resolveMediaUrl(raw) : '';
  }, [profile, user?.photoUrl]);

  const canAccessModule = useCallback(
    (moduleKey) => {
      if (!moduleKey || permissions.length === 0) return true;
      const needle = String(moduleKey).toLowerCase().replace(/[^a-z0-9]/g, '');
      const match = permissions.find((p) => {
        const name = String(p?.module || p?.moduleName || p?.moduleKey || '')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');
        return name && (name === needle || name.includes(needle) || needle.includes(name));
      });
      if (!match) return true;
      if (match.canView === false || match.hasAccess === false) return false;
      if (Array.isArray(match.actions)) {
        return match.actions.some((a) => String(a).toLowerCase().includes('view'));
      }
      return true;
    },
    [permissions]
  );

  // Filter academic years to ONLY those assigned (if explicit) and scoped to active Campus + Board
  const scopedAcademicYears = useMemo(() => {
    let list = academicYears;
    if (Array.isArray(profile?.assignedAcademicYears) && profile.assignedAcademicYears.length > 0) {
      const idSet = new Set(profile.assignedAcademicYears.map((y) => String(y.id ?? y.academicYearId)).filter(Boolean));
      const matched = list.filter((y) => idSet.has(String(y.id ?? y.academicYearId)));
      if (matched.length > 0) list = matched;
    } else {
      const assignedIds =
        Array.isArray(profile?.assignedAcademicYearIds) && profile.assignedAcademicYearIds.length > 0
          ? profile.assignedAcademicYearIds
          : Array.isArray(user?.assignedAcademicYearIds) && user.assignedAcademicYearIds.length > 0
          ? user.assignedAcademicYearIds
          : profile?.academicYearId || user?.academicYearId
          ? [profile?.academicYearId ?? user?.academicYearId]
          : null;
      if (assignedIds) {
        const idSet = new Set(assignedIds.map(String));
        const matched = list.filter((y) => idSet.has(String(y.id ?? y.academicYearId)));
        if (matched.length > 0) list = matched;
      }
    }

    const activeCampId = selectedCampus?.id ?? selectedCampus?.campusId;
    const activeBoardId = selectedBoard?.boardId ?? selectedBoard?.id;
    const byContext = list.filter((y) => {
      const matchCamp = !activeCampId || !y.campusId || String(y.campusId) === String(activeCampId);
      const matchBoard = !activeBoardId || !y.boardId || String(y.boardId) === String(activeBoardId);
      return matchCamp && matchBoard;
    });
    return byContext.length > 0 ? byContext : list;
  }, [academicYears, profile, user, selectedCampus, selectedBoard]);

  // Keep selectedAcademicYear valid inside scopedAcademicYears (prefer current active calendar year)
  useEffect(() => {
    if (scopedAcademicYears.length === 0) return;
    const curId = selectedAcademicYear?.academicYearId ?? selectedAcademicYear?.id;
    if (curId && scopedAcademicYears.some((y) => String(y.academicYearId ?? y.id) === String(curId))) {
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    const currentMatch =
      scopedAcademicYears.find(
        (y) =>
          y.startDate &&
          y.endDate &&
          String(y.startDate).slice(0, 10) <= todayIso &&
          String(y.endDate).slice(0, 10) >= todayIso
      ) ||
      scopedAcademicYears.find((y) =>
        String(y.academicYearName || y.yearName || y.name || '').includes(String(new Date().getFullYear()))
      ) ||
      scopedAcademicYears[0];
    if (currentMatch) setSelectedAcademicYear(currentMatch);
  }, [scopedAcademicYears, selectedAcademicYear]);

  const value = useMemo(
    () => ({
      staffId,
      profile,
      setProfile,
      photoUrl,
      campuses,
      boards,
      academicYears: scopedAcademicYears,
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
      permissions,
      canAccessModule,
      isPortalUnlocked,
      profileCompletionPct,
      connectionError,
      loading,
      refreshFacultyContext,
    }),
    [
      staffId,
      profile,
      photoUrl,
      campuses,
      boards,
      scopedAcademicYears,
      selectedCampus,
      selectedBoard,
      selectedAcademicYear,
      todayAttendance,
      unreadNotifications,
      permissions,
      canAccessModule,
      isPortalUnlocked,
      profileCompletionPct,
      connectionError,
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
