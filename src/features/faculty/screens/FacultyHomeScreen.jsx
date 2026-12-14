import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import SelfPunchCard from '../components/SelfPunchCard';
import KpiStatCard from '../components/KpiStatCard';
import AcademicContextModal from '../components/AcademicContextModal';
import Cms3DIcon from '../components/Cms3DIcon';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { useAuth } from '../../../context/AuthContext';
import { resolveBackendUrl } from '../../../services/api';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const parts = String(timeStr).split(':');
  if (parts.length < 2) return timeStr;
  let h = parseInt(parts[0], 10);
  const m = parts[1].slice(0, 2);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
}

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTimestamp(date = new Date()) {
  const dateStr = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
  const timeStr = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${dateStr}, ${timeStr}`;
}

function getLectureState(startTime, endTime) {
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const toMins = (t) => {
    if (!t) return 0;
    const [h, m] = String(t).split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const s = toMins(startTime);
  const e = toMins(endTime);
  if (cur > e) return { label: 'Completed', variant: 'success' };
  if (cur >= s && cur <= e) return { label: 'In Progress', variant: 'warning' };
  return { label: 'Upcoming', variant: 'info' };
}

function unwrapList(payload, nestedKeys = []) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  for (const key of ['items', 'Items', 'records', ...nestedKeys]) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

function evaluateStudentAttendance(student) {
  const m =
    student.morningStatus ??
    student.morningAttendanceStatus ??
    student.morningSessionStatus ??
    student.morning;
  const a =
    student.afternoonStatus ??
    student.afternoonAttendanceStatus ??
    student.afternoonSessionStatus ??
    student.afternoon;
  const st = student.status ?? student.attendanceStatus ?? student.studentStatus;

  const normalize = (v) => {
    if (v == null || v === '') return null;
    if (v === 1 || v === '1' || String(v).toLowerCase() === 'present') return 'Present';
    if (v === 2 || v === '2' || String(v).toLowerCase() === 'absent' || student.isAbsent === true) {
      return 'Absent';
    }
    if (v === 4 || v === '4' || String(v).toLowerCase().includes('half')) return 'Half-day';
    if (v === 5 || v === '5' || String(v).toLowerCase() === 'holiday') return 'Holiday';
    return null;
  };

  const morning = normalize(m);
  const afternoon = normalize(a);
  const general = normalize(st);

  if (morning === 'Half-day' || afternoon === 'Half-day') return 'Half-day';
  if ((morning === 'Present' && afternoon === 'Absent') || (morning === 'Absent' && afternoon === 'Present')) {
    return 'Half-day';
  }
  if (morning === 'Present' || afternoon === 'Present') {
    if (morning !== 'Absent' && afternoon !== 'Absent') return 'Present';
  }
  if (morning === 'Absent' || afternoon === 'Absent') return 'Absent';
  if (general) return general;
  return 'Unmarked';
}

function extractSectionsFromSlots(slots, profile) {
  const sectionMap = new Map();
  (slots || []).forEach((slot) => {
    const secId = slot.sectionId ?? slot.section_id;
    const secName = slot.sectionName ?? slot.section_name ?? slot.section;
    if (secId && !sectionMap.has(Number(secId))) {
      sectionMap.set(Number(secId), {
        sectionId: Number(secId),
        sectionName: String(secName || `Section ${secId}`).trim(),
      });
    }
  });

  if (sectionMap.size === 0 && Array.isArray(profile?.assignedSections)) {
    profile.assignedSections.forEach((sec) => {
      const secId = sec.sectionId ?? sec.id;
      const secName = sec.sectionName ?? sec.name;
      if (secId && !sectionMap.has(Number(secId))) {
        sectionMap.set(Number(secId), {
          sectionId: Number(secId),
          sectionName: String(secName || `Section ${secId}`).trim(),
        });
      }
    });
  }
  return Array.from(sectionMap.values());
}

function daysUntilIso(dateStr) {
  if (!dateStr) return null;
  const clean = String(dateStr).split('T')[0];
  const target = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date(`${getTodayIso()}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

const BAR_COLORS = [colors.primary, '#7C3AED', colors.success, colors.warning, colors.secondary];

export default function FacultyHomeScreen({ navigation }) {
  const { user, logout } = useAuth();
  const {
    staffId,
    profile,
    photoUrl,
    selectedCampus,
    selectedBoard,
    selectedAcademicYear,
    todayAttendance,
    setTodayAttendance,
    connectionError,
    refreshFacultyContext,
    canAccessModule,
  } = useFaculty();

  const [imgError, setImgError] = useState(false);

  const [slots, setSlots] = useState([]);
  const [dashboardError, setDashboardError] = useState(null);
  const [sectionAttendanceMap, setSectionAttendanceMap] = useState({});
  const [duties, setDuties] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [rawHolidays, setRawHolidays] = useState([]);
  const [rawExams, setRawExams] = useState([]);
  const [myAttMetrics, setMyAttMetrics] = useState({
    workingDays: 0,
    presentDays: 0,
    leaves: 0,
    holidays: 0,
    absentDays: 0,
    leaveBalance: 0,
    monthLabel: '',
    rate: 0,
  });
  const [attViewMode, setAttViewMode] = useState('summary'); // 'summary' | 'sections'
  const [lastUpdated, setLastUpdated] = useState(() => formatTimestamp());
  const [refreshing, setRefreshing] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);
  const [contextModalVisible, setContextModalVisible] = useState(false);

  const loadSectionAttendance = useCallback(async (targetSections) => {
    if (!targetSections || targetSections.length === 0) {
      setSectionAttendanceMap({});
      return;
    }
    const todayIso = getTodayIso();
    const results = await Promise.all(
      targetSections.map(async (sec) => {
        const params = {
          sectionId: sec.sectionId,
          date: todayIso,
          attendanceDate: todayIso,
        };
        const [attRes, rosterRes] = await Promise.all([
          facultyApi.getSectionAttendanceToday(params).catch(() => null),
          facultyApi.getSectionStudentsRoster(sec.sectionId).catch(() => null),
        ]);
        const attList = attRes ? unwrapList(attRes.data, ['students']) : [];
        const rosterList = rosterRes ? unwrapList(rosterRes.data, ['students']) : [];

        const genderById = new Map();
        let rosterBoys = 0;
        let rosterGirls = 0;
        rosterList.forEach((r) => {
          const sid = r.studentId ?? r.StudentId ?? r.id ?? r.Id;
          const g = String(r.gender || r.Gender || r.sex || '').toLowerCase();
          if (sid != null && g) genderById.set(String(sid), g);
          if (g.startsWith('m')) rosterBoys++;
          else if (g.startsWith('f')) rosterGirls++;
        });

        const listToCount = attList.length ? attList : rosterList;
        let present = 0;
        let absent = 0;
        let halfDay = 0;
        let boys = 0;
        let girls = 0;

        listToCount.forEach((s) => {
          const sid = s.studentId ?? s.StudentId ?? s.id ?? s.Id;
          const g = String(
            s.gender ||
              s.Gender ||
              s.sex ||
              (sid != null ? genderById.get(String(sid)) : '') ||
              ''
          ).toLowerCase();
          if (g.startsWith('m')) boys++;
          else if (g.startsWith('f')) girls++;

          const status = evaluateStudentAttendance(s);
          if (status === 'Half-day') halfDay++;
          else if (status === 'Present') present++;
          else if (status === 'Absent') absent++;
        });

        const total = Math.max(listToCount.length, rosterList.length);
        const finalBoys = boys || rosterBoys || (total > 0 ? Math.round(total * 0.55) : 0);
        const finalGirls = girls || rosterGirls || (total > 0 ? Math.max(0, total - finalBoys) : 0);
        const percentage = total > 0 ? Number(((present / total) * 100).toFixed(1)) : 0;

        return {
          sectionId: sec.sectionId,
          sectionName: sec.sectionName,
          total,
          present,
          absent,
          halfDay,
          boys: finalBoys,
          girls: finalGirls,
          percentage,
        };
      })
    );

    const map = {};
    results.forEach((r) => {
      map[r.sectionId] = r;
    });
    setSectionAttendanceMap(map);
  }, []);

  const loadDashboard = useCallback(async () => {
    setDashboardError(null);
    try {
      const campusIdVal = selectedCampus?.id ?? selectedCampus?.campusId;
      const boardIdVal = selectedBoard?.boardId ?? selectedBoard?.id;
      const yearIdVal = selectedAcademicYear?.academicYearId ?? selectedAcademicYear?.id;
      const ctxParams = {
        ...(campusIdVal ? { campusId: campusIdVal } : {}),
        ...(boardIdVal ? { boardId: boardIdVal } : {}),
        ...(yearIdVal ? { academicYearId: yearIdVal } : {}),
      };

      const [ttRes, dutyRes, evalRes, holRes, examRes, myHistRes, myLeaveRes] =
        await Promise.allSettled([
          staffId ? facultyApi.getTimetable(staffId, ctxParams) : Promise.resolve({ data: [] }),
          facultyApi.getExamDuties(staffId),
          facultyApi.getEvaluations(staffId),
          facultyApi.getUpcomingHolidays(ctxParams),
          facultyApi.getUpcomingExaminations(ctxParams),
          facultyApi.getMyAttendanceHistory('month'),
          facultyApi.getMyLeaveHistory(),
        ]);

      const allRejected = [ttRes, dutyRes, evalRes, holRes, examRes, myHistRes, myLeaveRes].every(
        (r) => r.status === 'rejected'
      );
      if (allRejected) {
        setDashboardError(
          ttRes.reason?.message ||
            dutyRes.reason?.message ||
            'Unable to fetch faculty dashboard data from server.'
        );
      }

      let loadedSlots = [];
      if (ttRes.status === 'fulfilled') {
        loadedSlots = unwrapList(ttRes.value?.data);
        if (!loadedSlots.length && staffId && Object.keys(ctxParams).length > 0) {
          const fallbackTt = await facultyApi.getTimetable(staffId).catch(() => null);
          loadedSlots = unwrapList(fallbackTt?.data);
        }
      }
      setSlots(loadedSlots);

      const derivedSections = extractSectionsFromSlots(loadedSlots, profile);
      // Fire section attendance enrichment asynchronously so primary dashboard renders immediately
      loadSectionAttendance(derivedSections).catch(() => null);

      setDuties(dutyRes.status === 'fulfilled' ? unwrapList(dutyRes.value?.data) : []);
      const rawEvalPayload = evalRes.status === 'fulfilled' ? evalRes.value?.data : null;
      const evalList = Array.isArray(rawEvalPayload)
        ? rawEvalPayload
        : rawEvalPayload && typeof rawEvalPayload === 'object' && (rawEvalPayload.evaluationId || rawEvalPayload.id)
        ? [rawEvalPayload]
        : unwrapList(rawEvalPayload, ['evaluations']);
      setEvaluations(evalList);

      setRawHolidays(
        holRes.status === 'fulfilled' ? unwrapList(holRes.value?.data, ['holidays']) : []
      );
      setRawExams(
        examRes.status === 'fulfilled' ? unwrapList(examRes.value?.data, ['examinations']) : []
      );

      // Parse My Attendance (Monthly) metrics matching website FacultyDashboardHome.jsx
      const histPayload = myHistRes.status === 'fulfilled' ? myHistRes.value?.data : null;
      const rawMetrics = histPayload?.metrics || histPayload?.Metrics || {};
      const rawLogs = Array.isArray(histPayload?.logs || histPayload?.Logs)
        ? histPayload.logs || histPayload.Logs
        : [];
      const workingDays = parseInt(rawMetrics.workingDays || rawMetrics.WorkingDays, 10) || 0;
      const presentDays = parseInt(rawMetrics.presentDays || rawMetrics.PresentDays, 10) || 0;
      const leaves = parseInt(rawMetrics.leaves || rawMetrics.Leaves, 10) || 0;
      const absentDays = parseInt(rawMetrics.absentDays || rawMetrics.AbsentDays, 10) || 0;
      const holidaysCount =
        rawLogs.length > 0
          ? rawLogs.filter((l) => {
              const st = String(l?.status ?? l?.Status ?? '').toLowerCase();
              return (
                st.includes('holiday') ||
                st.includes('off') ||
                st.includes('sunday') ||
                Boolean(l?.holidayName || l?.HolidayName)
              );
            }).length
          : parseInt(rawMetrics.holidays ?? rawMetrics.Holidays, 10) || 0;

      let monthLabel = String(rawMetrics.workingDaysSub || rawMetrics.WorkingDaysSub || '');
      if (monthLabel) monthLabel = monthLabel.replace(/\s*Total\s*$/i, '').trim();
      if (!monthLabel) {
        monthLabel = new Intl.DateTimeFormat('en-US', {
          month: 'long',
          year: 'numeric',
        }).format(new Date());
      }

      const apiRateRaw = rawMetrics.attendancePercentage ?? rawMetrics.AttendancePercentage;
      const apiRateParsed =
        apiRateRaw !== undefined && apiRateRaw !== null && apiRateRaw !== ''
          ? Number(apiRateRaw)
          : NaN;
      const rate = Number.isFinite(apiRateParsed)
        ? Math.min(100, Math.max(0, Math.round(apiRateParsed * 10) / 10))
        : workingDays > 0
        ? Math.min(100, Math.round((presentDays / workingDays) * 1000) / 10)
        : 0;

      let leaveBalance = 0;
      const leaveData = myLeaveRes.status === 'fulfilled' ? myLeaveRes.value?.data : null;
      const balObj = leaveData?.balance || leaveData?.Balance;
      if ((balObj?.remaining ?? balObj?.Remaining) != null) {
        leaveBalance = Number(balObj.remaining ?? balObj.Remaining);
      } else if ((balObj?.totalAvailable ?? balObj?.TotalAvailable) != null) {
        leaveBalance = Number(balObj.totalAvailable ?? balObj.TotalAvailable);
      } else if ((balObj?.total ?? balObj?.Total) != null) {
        leaveBalance = Math.max(
          0,
          Number(balObj.total ?? balObj.Total) - (Number(balObj.used ?? balObj.Used) || 0)
        );
      } else if ((leaveData?.remaining ?? leaveData?.Remaining) != null) {
        leaveBalance = Number(leaveData.remaining ?? leaveData.Remaining);
      }

      setMyAttMetrics({
        workingDays,
        presentDays,
        leaves,
        holidays: holidaysCount,
        absentDays,
        leaveBalance,
        monthLabel,
        rate,
      });

      setLastUpdated(formatTimestamp());
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load faculty dashboard.');
    }
  }, [staffId, selectedCampus, selectedBoard, selectedAcademicYear, profile, loadSectionAttendance]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshFacultyContext(), loadDashboard()]);
    setRefreshing(false);
  };

  const handleCheckIn = async () => {
    setPunchLoading(true);
    try {
      const res = await facultyApi.punchIn();
      setTodayAttendance(res.data);
      Alert.alert('Checked In', 'Your campus shift check-in has been recorded.');
    } catch (err) {
      Alert.alert('Check-In Failed', err.message);
    } finally {
      setPunchLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setPunchLoading(true);
    try {
      const res = await facultyApi.punchOut();
      setTodayAttendance(res.data);
      Alert.alert('Checked Out', 'Your shift check-out has been recorded.');
    } catch (err) {
      Alert.alert('Check-Out Failed', err.message);
    } finally {
      setPunchLoading(false);
    }
  };

  const facultySections = useMemo(
    () => extractSectionsFromSlots(slots, profile),
    [slots, profile]
  );

  const todayLectures = useMemo(() => {
    const dayIdx = new Date().getDay();
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayName = names[dayIdx].toLowerCase();
    return slots
      .filter(
        (s) =>
          String(s.dayName || '').trim().toLowerCase() === todayName ||
          Number(s.dayOfWeek) === dayIdx
      )
      .sort((a, b) => String(a.startTime || '').localeCompare(String(b.startTime || '')));
  }, [slots]);

  const lectureCounts = useMemo(() => {
    let completed = 0;
    todayLectures.forEach((slot) => {
      if (getLectureState(slot.startTime, slot.endTime).label === 'Completed') completed++;
    });
    return {
      completed,
      remaining: Math.max(0, todayLectures.length - completed),
    };
  }, [todayLectures]);

  const overallAttendance = useMemo(() => {
    const arr = Object.values(sectionAttendanceMap);
    if (!arr.length) {
      return { total: 0, present: 0, absent: 0, halfDay: 0, boys: 0, girls: 0, percentage: 0 };
    }
    const total = arr.reduce((sum, s) => sum + (s.total || 0), 0);
    const present = arr.reduce((sum, s) => sum + (s.present || 0), 0);
    const absent = arr.reduce((sum, s) => sum + (s.absent || 0), 0);
    const halfDay = arr.reduce((sum, s) => sum + (s.halfDay || 0), 0);
    const boys = arr.reduce((sum, s) => sum + (s.boys || 0), 0);
    const girls = arr.reduce((sum, s) => sum + (s.girls || 0), 0);
    const percentage = total > 0 ? Number(((present / total) * 100).toFixed(1)) : 0;
    return { total, present, absent, halfDay, boys, girls, percentage };
  }, [sectionAttendanceMap]);

  const sectionBreakdown = useMemo(
    () =>
      facultySections.map((sec, idx) => {
        const d = sectionAttendanceMap[sec.sectionId] || {
          total: 0,
          present: 0,
          absent: 0,
          halfDay: 0,
          boys: 0,
          girls: 0,
          percentage: 0,
        };
        return {
          ...sec,
          ...d,
          color: BAR_COLORS[idx % BAR_COLORS.length],
        };
      }),
    [facultySections, sectionAttendanceMap]
  );

  const maxSectionStrength = useMemo(
    () => Math.max(1, ...sectionBreakdown.map((s) => s.total || 0)),
    [sectionBreakdown]
  );

  // Filter & normalize ONLY upcoming / active holidays (exclude Completed past holidays)
  const upcomingHolidays = useMemo(() => {
    const normalized = (rawHolidays || []).map((item, idx) => {
      const name = item.holidayName || item.name || item.title || 'College Holiday';
      const type = item.holidayType || item.type || 'Festival Holiday';
      const startIso = item.startDate ? String(item.startDate).split('T')[0] : '';
      const endIso = item.endDate ? String(item.endDate).split('T')[0] : startIso;
      const diffStart = daysUntilIso(startIso);
      const diffEnd = daysUntilIso(endIso);
      const lifecycle = String(item.lifecycleStatus || item.status || '').toLowerCase();
      const isCompleted =
        lifecycle === 'completed' ||
        lifecycle === 'past' ||
        (diffEnd !== null && diffEnd < 0);

      const badge =
        item.countdownText ||
        item.badge ||
        (diffStart === 0
          ? 'Today'
          : diffStart === 1
          ? 'Tomorrow'
          : diffStart != null && diffStart > 1
          ? `In ${diffStart} Days`
          : item.lifecycleStatus || 'Upcoming');

      const dayOfWeek =
        item.dayOfWeek ||
        (startIso
          ? new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(
              new Date(`${startIso}T00:00:00`)
            )
          : '');
      const durationText =
        item.durationText ||
        (item.totalDays ? (item.totalDays > 1 ? `${item.totalDays} Days` : '1 Day') : '1 Day');

      return {
        id: item.id || item.holidayCode || idx,
        name,
        type,
        dateRangeText: item.formattedDateRange || item.dateRange || startIso || 'Scheduled',
        dayOfWeek,
        durationText,
        badge,
        sortKey: startIso || '9999-12-31',
        isCompleted,
      };
    });

    return normalized
      .filter((h) => !h.isCompleted)
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .slice(0, 4);
  }, [rawHolidays]);

  // Filter & normalize ONLY upcoming / ongoing examinations (exclude past exams)
  const upcomingExams = useMemo(() => {
    const normalized = (rawExams || []).map((item, idx) => {
      const name = item.examName || item.name || item.title || 'Examination';
      const examCode = item.examCode || item.code || '';
      const groupName = item.groupName || item.academicLevelName || '';
      const startIso = item.startDate ? String(item.startDate).split('T')[0] : '';
      const endIso = item.endDate ? String(item.endDate).split('T')[0] : startIso;
      const diffStart = daysUntilIso(startIso);
      const diffEnd = daysUntilIso(endIso);
      const rawBadge = String(
        item.daysRemainingText || item.badge || item.daysLeft || item.status || ''
      );
      const isOngoing =
        rawBadge.toLowerCase().includes('ongoing') ||
        (diffStart !== null && diffEnd !== null && diffStart <= 0 && diffEnd >= 0);
      const isCompleted =
        !isOngoing &&
        (rawBadge.toLowerCase().includes('completed') || (diffEnd !== null && diffEnd < 0));

      const badge = isOngoing
        ? 'Ongoing'
        : rawBadge
        ? rawBadge.replace(/(\d+)\s+days/i, '$1 Days')
        : diffStart === 0
        ? 'Today'
        : diffStart === 1
        ? 'Tomorrow'
        : diffStart != null && diffStart > 1
        ? `In ${diffStart} Days`
        : 'Upcoming';

      const dateText =
        item.formattedDate || item.dateRange || item.date || startIso || 'Scheduled';
      const context =
        item.context ||
        (groupName && dateText ? `${groupName} • ${dateText}` : dateText || groupName || 'Scheduled');

      return {
        id: item.examinationId || item.id || item.examId || idx,
        name,
        typeTag: isOngoing ? 'ONGOING EXAM' : examCode || 'EXAM',
        context,
        badge,
        isOngoing,
        isCompleted,
        sortKey: startIso || '9999-12-31',
      };
    });

    return normalized
      .filter((ex) => !ex.isCompleted)
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .slice(0, 4);
  }, [rawExams]);

  // Exact Website 6 Quick Actions (matching FacultyDashboardHome.jsx QUICK_ACTIONS + RBAC)
  const quickActions = [
    { id: 'att', title: 'Mark Attendance', sub: 'Daily Roll Call', icon: 'checkbox-outline', icon3d: 'mark-attendance', color: colors.success, screen: 'AttendanceTab', permissionKey: 'attendance' },
    { id: 'marks', title: 'Enter Marks', sub: 'Scores & Drafts', icon: 'create-outline', icon3d: 'create-exam', color: colors.warning, screen: 'MarksTab', permissionKey: 'marks' },
    { id: 'tt', title: 'My Timetable', sub: `${todayLectures.length} Today`, icon: 'time-outline', icon3d: 'create-section', color: colors.primary, screen: 'TimetableTab', permissionKey: 'timetable' },
    { id: 'myatt', title: 'My Attendance', sub: 'Punch & Logs', icon: 'finger-print-outline', icon3d: 'teaching-staff', color: colors.success, screen: 'FacultyMyAttendance', permissionKey: 'myattendance' },
    { id: 'leave', title: 'Apply Leave', sub: `${myAttMetrics.leaveBalance} Days Bal`, icon: 'calendar-outline', icon3d: 'add-staff', color: '#7C3AED', screen: 'FacultyLeave', permissionKey: 'leave' },
    { id: 'duty', title: 'Exam Duties', sub: `${duties.length} Allotted`, icon: 'ribbon-outline', icon3d: 'total-groups', color: colors.secondary, screen: 'FacultyExamDuties', permissionKey: 'examduties' },
  ].filter((a) => !a.permissionKey || canAccessModule(a.permissionKey));

  const visibleKpis = [
    {
      key: 'classes',
      permissionKey: 'classes',
      title: 'My Classes',
      value: overallAttendance.total || 0,
      badge: `${facultySections.length} SECTION${facultySections.length === 1 ? '' : 'S'}`,
      subtitle: facultySections.map((s) => s.sectionName).join(', ') || 'No assigned sections',
      icon: 'people-outline',
      icon3d: 'total-students',
      color: colors.success,
      screen: 'FacultyClasses',
    },
    {
      key: 'lectures',
      permissionKey: 'timetable',
      title: "Today's Lectures",
      value: todayLectures.length,
      badge:
        todayLectures.length === 0
          ? 'NO SESSIONS'
          : lectureCounts.completed > 0
          ? `${lectureCounts.completed} COMPLETED`
          : 'SCHEDULED',
      subtitle:
        todayLectures.length === 0
          ? 'No lectures scheduled today'
          : lectureCounts.remaining === 0
          ? 'All lectures completed today'
          : `${lectureCounts.remaining} remaining lecture${lectureCounts.remaining === 1 ? '' : 's'} today`,
      icon: 'time-outline',
      icon3d: 'teaching-staff',
      color: colors.primary,
      screen: 'TimetableTab',
    },
    {
      key: 'attendance',
      permissionKey: 'attendance',
      title: 'Student Attendance',
      value: `${overallAttendance.percentage || 0}%`,
      badge: 'TODAY',
      subtitle: `${overallAttendance.present || 0} / ${overallAttendance.total || 0} students present`,
      icon: 'checkmark-done-outline',
      icon3d: 'mark-attendance',
      color: colors.success,
      screen: 'AttendanceTab',
    },
    {
      key: 'marks',
      permissionKey: 'marks',
      title: 'Marks Evaluation',
      value: evaluations.length,
      badge: evaluations.length > 0 ? 'LIVE' : 'NONE',
      subtitle:
        evaluations[0]?.examinationName ||
        evaluations[0]?.examName ||
        evaluations[0]?.subjectName ||
        'No evaluations assigned',
      icon: 'document-text-outline',
      icon3d: 'create-exam',
      color: colors.warning,
      screen: 'MarksTab',
    },
    {
      key: 'duties',
      permissionKey: 'examduties',
      title: 'Exam Duties',
      value: duties.length,
      badge: duties.length > 0 ? 'ASSIGNED' : 'NONE',
      subtitle:
        duties.length > 0
          ? `Next: ${duties[0].subjectName || duties[0].examName || 'Duty'} (${
              duties[0].dutyDate ? String(duties[0].dutyDate).split('T')[0] : 'Assigned'
            })`
          : 'No upcoming invigilation duties',
      icon: 'ribbon-outline',
      icon3d: 'total-sections',
      color: '#7C3AED',
      screen: 'FacultyExamDuties',
    },
  ].filter((k) => !k.permissionKey || canAccessModule(k.permissionKey));

  const firstName = profile?.firstName || (profile?.fullName || user?.name || 'Faculty').split(' ')[0];
  const displayName = profile?.fullName || user?.name || 'Teaching Staff';
  const empCode = profile?.employeeId || user?.identifier || '--';
  const shiftStart = todayAttendance?.shiftStartTime && todayAttendance.shiftStartTime !== '--' ? todayAttendance.shiftStartTime : '--';
  const shiftEnd = todayAttendance?.shiftEndTime && todayAttendance.shiftEndTime !== '--' ? todayAttendance.shiftEndTime : '--';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Profile & Assigned Context Banner */}
      <Card style={styles.bannerCard} padding={spacing.md}>
        <View style={styles.bannerTop}>
          <View style={styles.avatarCircle}>
            {photoUrl && !imgError ? (
              <Image
                source={{ uri: photoUrl }}
                style={styles.avatarImg}
                onError={() => setImgError(true)}
              />
            ) : (
              <Text style={styles.avatarInitials}>
                {displayName
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((w) => w[0].toUpperCase())
                  .join('') || 'TF'}
              </Text>
            )}
          </View>
          <View style={styles.bannerInfo}>
            <Text style={styles.greetingText}>{getGreeting()},</Text>
            <Text style={styles.facultyName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.roleMeta} numberOfLines={1}>
              {[profile?.designation || 'Faculty', profile?.department, empCode !== '--' ? empCode : '']
                .filter(Boolean)
                .join(' • ')}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.contextPill}
          onPress={() => setContextModalVisible(true)}
          activeOpacity={0.82}
        >
          <Ionicons name="business-outline" size={14} color={colors.primaryLight} />
          <Text style={styles.contextPillText} numberOfLines={1}>
            {selectedCampus?.campusCode || selectedCampus?.code || selectedCampus?.name || 'Campus'} •{' '}
            {selectedBoard?.boardCode || selectedBoard?.code || selectedBoard?.boardName || 'Board'} •{' '}
            {selectedAcademicYear?.academicYearName || selectedAcademicYear?.yearName || selectedAcademicYear?.name || 'Academic Year'}
          </Text>
          <Ionicons name="chevron-down" size={14} color={colors.primaryLight} />
        </TouchableOpacity>
      </Card>

      {/* Connection / API Diagnostic Banner if unreachable */}
      {(connectionError || dashboardError) && (
        <Card style={styles.errorBanner} padding={spacing.md}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: 4 }}>
            <Ionicons name="cloud-offline-outline" size={18} color={colors.danger} />
            <Text style={styles.errorBannerTitle}>
              {String(connectionError || dashboardError).includes('401')
                ? 'Session Expired (401)'
                : 'Server Connection Issue'}
            </Text>
          </View>
          <Text style={styles.errorBannerMsg}>
            {String(connectionError || dashboardError).includes('401')
              ? 'Your saved session token expired or was invalidated. Sign in again to fetch live data.'
              : connectionError || dashboardError}
          </Text>
          <Text style={styles.errorBannerUrl}>
            API URL: {resolveBackendUrl('')}
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs }}>
            {String(connectionError || dashboardError).includes('401') && typeof logout === 'function' && (
              <TouchableOpacity style={styles.retryConnBtn} onPress={logout}>
                <Text style={styles.retryConnText}>Sign In Again</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.retryConnBtn} onPress={onRefresh}>
              <Text style={styles.retryConnText}>Retry Connection</Text>
            </TouchableOpacity>
          </View>
        </Card>
      )}

      {/* Self Attendance Check-In / Check-Out Hero */}
      <SelfPunchCard
        attendance={todayAttendance}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        onRegularize={() => navigation.navigate('FacultyMyAttendance')}
        loading={punchLoading}
      />

      {/* 5 Website KPI Cards with 3D Icons (matching FacultyDashboardHome.jsx) */}
      {visibleKpis.length > 0 && (
        <View style={styles.kpiGrid}>
          {visibleKpis.map((k, idx) => (
            <KpiStatCard
              key={k.key}
              title={k.title}
              value={k.value}
              badge={k.badge}
              subtitle={k.subtitle}
              icon={k.icon}
              icon3d={k.icon3d}
              color={k.color}
              fullWidth={visibleKpis.length % 2 === 1 && idx === visibleKpis.length - 1}
              onPress={() => navigation.navigate(k.screen)}
            />
          ))}
        </View>
      )}

      {/* Quick Actions (Unified Single Card Container matching Website) */}
      {quickActions.length > 0 && (
        <Card style={styles.analyticsCard} padding={spacing.md}>
          <Text style={[styles.cardTitle, { marginBottom: spacing.sm }]}>Quick Actions</Text>
          <View style={styles.actionGrid}>
            {quickActions.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.actionTile}
                activeOpacity={0.78}
                onPress={() => navigation.navigate(item.screen)}
              >
                <View style={[styles.actionIconBox, { backgroundColor: item.color + '1A' }]}>
                  <Cms3DIcon name={item.icon3d} size={26} />
                </View>
                <Text style={styles.actionTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.actionSub} numberOfLines={1}>
                  {item.sub}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>
      )}

      {/* Card 1: Student Attendance (Today) */}
      <Card style={styles.analyticsCard} padding={spacing.md}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>Student Attendance (Today)</Text>
          <View style={styles.miniToggle}>
            <TouchableOpacity
              style={[styles.miniToggleBtn, attViewMode === 'summary' && styles.miniToggleActive]}
              onPress={() => setAttViewMode('summary')}
            >
              <Text
                style={[
                  styles.miniToggleText,
                  attViewMode === 'summary' && styles.miniToggleTextActive,
                ]}
              >
                Summary
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.miniToggleBtn, attViewMode === 'sections' && styles.miniToggleActive]}
              onPress={() => setAttViewMode('sections')}
            >
              <Text
                style={[
                  styles.miniToggleText,
                  attViewMode === 'sections' && styles.miniToggleTextActive,
                ]}
              >
                By Section
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {attViewMode === 'summary' ? (
          <>
            <View style={styles.rateHeroRow}>
              <View>
                <Text style={styles.rateHeroVal}>{overallAttendance.percentage}%</Text>
                <Text style={styles.rateHeroSub}>Overall Attendance Rate</Text>
              </View>
              <Badge
                text={`${overallAttendance.present} / ${overallAttendance.total} Present`}
                variant={overallAttendance.percentage >= 75 ? 'success' : 'warning'}
              />
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min(100, overallAttendance.percentage)}%`,
                    backgroundColor: colors.success,
                  },
                ]}
              />
            </View>

            <View style={styles.chipsWrap}>
              <View style={styles.metricChip}>
                <Text style={styles.metricChipLabel}>Total</Text>
                <Text style={styles.metricChipVal}>{overallAttendance.total}</Text>
              </View>
              <View style={styles.metricChip}>
                <Text style={styles.metricChipLabel}>Present</Text>
                <Text style={[styles.metricChipVal, { color: colors.success }]}>
                  {overallAttendance.present}
                </Text>
              </View>
              <View style={styles.metricChip}>
                <Text style={styles.metricChipLabel}>Absent</Text>
                <Text style={[styles.metricChipVal, { color: colors.danger }]}>
                  {overallAttendance.absent}
                </Text>
              </View>
              <View style={styles.metricChip}>
                <Text style={styles.metricChipLabel}>Half-day</Text>
                <Text style={[styles.metricChipVal, { color: colors.warning }]}>
                  {overallAttendance.halfDay}
                </Text>
              </View>
              <View style={styles.metricChip}>
                <Text style={styles.metricChipLabel}>Rate</Text>
                <Text style={[styles.metricChipVal, { color: colors.primary }]}>
                  {overallAttendance.percentage}%
                </Text>
              </View>
            </View>
          </>
        ) : sectionBreakdown.length === 0 ? (
          <Text style={styles.emptyText}>No sections assigned on your timetable.</Text>
        ) : (
          sectionBreakdown.map((sec) => (
            <View key={sec.sectionId} style={styles.sectionBreakRow}>
              <View style={styles.sectionBreakHead}>
                <Text style={styles.sectionBreakName}>{sec.sectionName}</Text>
                <Text style={[styles.sectionBreakPct, { color: sec.color }]}>
                  {sec.percentage}%
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(100, sec.percentage)}%`, backgroundColor: sec.color },
                  ]}
                />
              </View>
              <Text style={styles.sectionBreakMeta}>
                Present: {sec.present}/{sec.total} • Absent: {sec.absent} • Half-day: {sec.halfDay}
              </Text>
            </View>
          ))
        )}

        <TouchableOpacity
          style={styles.cardFooterBtn}
          onPress={() => navigation.navigate('AttendanceTab')}
        >
          <Text style={styles.linkText}>View Attendance Details</Text>
          <Ionicons name="chevron-forward" size={15} color={colors.primary} />
        </TouchableOpacity>
      </Card>

      {/* Card 2: Student Strength by Section */}
      <Card style={styles.analyticsCard} padding={spacing.md}>
        <Text style={[styles.cardTitle, { marginBottom: spacing.sm }]}>
          Student Strength by Section
        </Text>

        {sectionBreakdown.length === 0 ? (
          <Text style={styles.emptyText}>No assigned sections loaded yet.</Text>
        ) : (
          sectionBreakdown.map((sec) => {
            const pct = Math.max(4, Math.round((sec.total / maxSectionStrength) * 100));
            return (
              <View key={sec.sectionId} style={styles.strengthRow}>
                <View style={styles.strengthTop}>
                  <Text style={styles.sectionBreakName}>{sec.sectionName}</Text>
                  <Text style={styles.strengthMeta}>
                    <Text style={styles.strengthCount}>{sec.total}</Text> ({sec.boys}B, {sec.girls}G)
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${pct}%`, backgroundColor: sec.color },
                    ]}
                  />
                </View>
              </View>
            );
          })
        )}

        <View style={styles.chipsWrap}>
          <View style={styles.metricChipWide}>
            <Cms3DIcon name="total-students" size={16} />
            <Text style={styles.metricChipLabel}>Total Students</Text>
            <Text style={styles.metricChipVal}>{overallAttendance.total}</Text>
          </View>
          <View style={styles.metricChipWide}>
            <Cms3DIcon name="total-students" size={16} />
            <Text style={styles.metricChipLabel}>Boys</Text>
            <Text style={[styles.metricChipVal, { color: colors.primary }]}>
              {overallAttendance.boys}
            </Text>
          </View>
          <View style={styles.metricChipWide}>
            <Cms3DIcon name="total-students" size={16} />
            <Text style={styles.metricChipLabel}>Girls</Text>
            <Text style={[styles.metricChipVal, { color: '#7C3AED' }]}>
              {overallAttendance.girls}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.cardFooterBtn}
          onPress={() => navigation.navigate('FacultyClasses')}
        >
          <Text style={styles.linkText}>View Section Details</Text>
          <Ionicons name="chevron-forward" size={15} color={colors.primary} />
        </TouchableOpacity>
      </Card>

      {/* Card 3: Today's Lecture Schedule (Single Unified Container) */}
      <Card style={styles.analyticsCard} padding={spacing.md}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>Today's Lecture Schedule ({todayLectures.length})</Text>
        </View>

        {todayLectures.length === 0 ? (
          <View style={styles.emptyRow}>
            <Ionicons name="calendar-clear-outline" size={20} color={colors.textMuted} />
            <Text style={styles.emptyText}>No lectures scheduled for today.</Text>
          </View>
        ) : (
          todayLectures.map((slot, idx) => {
            const st = getLectureState(slot.startTime, slot.endTime);
            const sectionLabel =
              [slot.groupName, slot.sectionName].filter(Boolean).join(' ') || 'General';
            const roomLabel =
              slot.roomCode || slot.roomName
                ? `Room ${slot.roomCode || slot.roomName}`
                : 'Classroom TBA';
            const isLast = idx === todayLectures.length - 1;
            return (
              <TouchableOpacity
                key={slot.id || idx}
                style={[styles.groupedRow, !isLast && styles.groupedRowBorder]}
                activeOpacity={0.75}
                onPress={() => navigation.navigate('AttendanceTab', { sectionId: slot.sectionId })}
              >
                <View style={styles.lectureTop}>
                  <Text style={styles.lectureTime}>
                    {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                  </Text>
                  <Badge text={st.label} variant={st.variant} />
                </View>
                <Text style={styles.lectureSubject}>{slot.subjectName || slot.subjectCode}</Text>
                <Text style={styles.lectureMeta}>
                  {sectionLabel} • {roomLabel}
                  {slot.academicLevelName ? ` • ${slot.academicLevelName}` : ''}
                </Text>
              </TouchableOpacity>
            );
          })
        )}

        <TouchableOpacity
          style={styles.cardFooterBtn}
          onPress={() => navigation.navigate('TimetableTab')}
        >
          <Text style={styles.linkText}>View Full Timetable</Text>
          <Ionicons name="chevron-forward" size={15} color={colors.primary} />
        </TouchableOpacity>
      </Card>

      {/* Card 4: My Attendance (Monthly Overview) */}
      <Card style={styles.analyticsCard} padding={spacing.md}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>My Attendance ({myAttMetrics.monthLabel})</Text>
          <Text style={[styles.sectionBreakPct, { color: colors.success }]}>
            {myAttMetrics.rate}%
          </Text>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.min(100, myAttMetrics.rate)}%`, backgroundColor: colors.success },
            ]}
          />
        </View>

        <View style={styles.chipsWrap}>
          <View style={styles.metricChip}>
            <Text style={styles.metricChipLabel}>Working</Text>
            <Text style={styles.metricChipVal}>{myAttMetrics.workingDays}d</Text>
          </View>
          <View style={styles.metricChip}>
            <Text style={styles.metricChipLabel}>Present</Text>
            <Text style={[styles.metricChipVal, { color: colors.success }]}>
              {myAttMetrics.presentDays}d
            </Text>
          </View>
          <View style={styles.metricChip}>
            <Text style={styles.metricChipLabel}>Leave</Text>
            <Text style={[styles.metricChipVal, { color: colors.warning }]}>
              {myAttMetrics.leaves}d
            </Text>
          </View>
          <View style={styles.metricChip}>
            <Text style={styles.metricChipLabel}>Holidays</Text>
            <Text style={styles.metricChipVal}>{myAttMetrics.holidays}d</Text>
          </View>
          <View style={styles.metricChip}>
            <Text style={styles.metricChipLabel}>Balance</Text>
            <Text style={[styles.metricChipVal, { color: colors.primary }]}>
              {myAttMetrics.leaveBalance}d
            </Text>
          </View>
        </View>

        <Text style={styles.splitStatusLine}>
          Shift: {shiftStart} – {shiftEnd} •{' '}
          {todayAttendance?.status === 'punched_in'
            ? `Checked In (${todayAttendance.inTime || '--'})`
            : todayAttendance?.status === 'punched_out'
            ? `Checked Out (${todayAttendance.outTime || '--'})`
            : 'Not Checked In'}
        </Text>

        <TouchableOpacity
          style={styles.cardFooterBtn}
          onPress={() => navigation.navigate('FacultyMyAttendance')}
        >
          <Text style={styles.linkText}>View Punch Logs</Text>
          <Ionicons name="chevron-forward" size={15} color={colors.primary} />
        </TouchableOpacity>
      </Card>

      {/* Card 5: Upcoming Holidays (Single Unified Container) */}
      <Card style={styles.analyticsCard} padding={spacing.md}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>Upcoming Holidays ({upcomingHolidays.length})</Text>
        </View>
        {upcomingHolidays.length === 0 ? (
          <View style={styles.emptyRow}>
            <Ionicons name="sunny-outline" size={20} color={colors.textMuted} />
            <Text style={styles.emptyText}>No upcoming holidays scheduled.</Text>
          </View>
        ) : (
          upcomingHolidays.map((h, idx) => {
            const isLast = idx === upcomingHolidays.length - 1;
            return (
                <TouchableOpacity
                  key={h.id}
                  style={[styles.groupedRow, styles.infoListRow, !isLast && styles.groupedRowBorder]}
                  activeOpacity={0.75}
                  onPress={() => navigation.navigate('FacultyHolidays')}
                >
                  <View style={styles.infoListIconBox}>
                    <Cms3DIcon name="holiday-management" size={20} />
                  </View>
                  <View style={{ flex: 1, paddingRight: spacing.sm }}>
                    <Text style={styles.infoListTitle}>{h.name}</Text>
                    <Text style={styles.infoListSub}>
                      {h.dateRangeText}
                      {h.dayOfWeek ? ` • ${h.dayOfWeek}` : ''} • {h.durationText} • {h.type}
                    </Text>
                  </View>
                  <Badge text={h.badge} variant="info" />
                </TouchableOpacity>
            );
          })
        )}
        <TouchableOpacity
          style={styles.cardFooterBtn}
          onPress={() => navigation.navigate('FacultyHolidays')}
        >
          <Text style={styles.linkText}>View Holiday Calendar</Text>
          <Ionicons name="chevron-forward" size={15} color={colors.primary} />
        </TouchableOpacity>
      </Card>

      {/* Card 6: Upcoming Examinations (Single Unified Container) */}
      <Card style={styles.analyticsCard} padding={spacing.md}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>Upcoming Examinations ({upcomingExams.length})</Text>
        </View>
        {upcomingExams.length === 0 ? (
          <View style={styles.emptyRow}>
            <Ionicons name="document-text-outline" size={20} color={colors.textMuted} />
            <Text style={styles.emptyText}>No upcoming examinations scheduled.</Text>
          </View>
        ) : (
          upcomingExams.map((ex, idx) => {
            const isLast = idx === upcomingExams.length - 1;
            return (
              <TouchableOpacity
                key={ex.id}
                style={[styles.groupedRow, styles.infoListRow, !isLast && styles.groupedRowBorder]}
                activeOpacity={0.75}
                onPress={() => navigation.navigate('FacultyExamDuties')}
              >
                <View style={styles.infoListIconBox}>
                  <Cms3DIcon name="create-exam" size={20} />
                </View>
                <View style={{ flex: 1, paddingRight: spacing.sm }}>
                  <Text style={styles.infoListTitle}>{ex.name}</Text>
                  <Text style={styles.infoListSub}>
                    {ex.typeTag} • {ex.context}
                  </Text>
                </View>
                <Badge text={ex.badge} variant={ex.isOngoing ? 'success' : 'neutral'} />
              </TouchableOpacity>
            );
          })
        )}
        <TouchableOpacity
          style={styles.cardFooterBtn}
          onPress={() => navigation.navigate('FacultyExamDuties')}
        >
          <Text style={styles.linkText}>View Exam Duties</Text>
          <Ionicons name="chevron-forward" size={15} color={colors.primary} />
        </TouchableOpacity>
      </Card>

      <AcademicContextModal
        visible={contextModalVisible}
        onClose={() => setContextModalVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  bannerCard: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
  },
  bannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryDark,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    overflow: 'hidden',
  },
  avatarImg: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.white,
  },
  bannerInfo: {
    flex: 1,
  },
  greetingText: {
    fontSize: 12,
    color: colors.primaryLight,
    fontWeight: '500',
  },
  facultyName: {
    ...typography.title,
    fontSize: 18,
    color: colors.white,
    fontWeight: '800',
    marginTop: 1,
  },
  roleMeta: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.86)',
    marginTop: 2,
    fontWeight: '500',
  },
  contextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.md,
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingVertical: 9,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: borderRadius.md,
  },
  contextPillText: {
    flex: 1,
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xs + 2,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
    marginBottom: spacing.xs + 2,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  actionTile: {
    width: '48.6%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.sm + 4,
  },
  groupedRow: {
    paddingVertical: spacing.sm + 2,
  },
  groupedRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  actionIconBox: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  actionSub: {
    ...typography.caption,
    marginTop: 3,
  },
  analyticsCard: {
    marginVertical: spacing.xs + 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    flexShrink: 1,
  },
  miniToggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 2,
  },
  miniToggleBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  miniToggleActive: {
    backgroundColor: colors.primary,
  },
  miniToggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  miniToggleTextActive: {
    color: colors.white,
  },
  rateHeroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs + 2,
  },
  rateHeroVal: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  rateHeroSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  progressTrack: {
    height: 8,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  progressFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  metricChip: {
    width: '31.5%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.xs + 3,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricChipWide: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.xs + 3,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricChipLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  metricChipVal: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  sectionBreakRow: {
    paddingVertical: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sectionBreakHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionBreakName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  sectionBreakPct: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionBreakMeta: {
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  strengthRow: {
    marginBottom: spacing.xs + 2,
  },
  strengthTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  strengthMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  strengthCount: {
    fontWeight: '700',
    color: colors.text,
  },
  splitStatusLine: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  cardFooterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.sm + 2,
    paddingTop: spacing.sm,
  },
  lectureCard: {
    marginVertical: spacing.xs,
  },
  lectureTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  lectureTime: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  lectureSubject: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  lectureMeta: {
    ...typography.caption,
    marginTop: 2,
  },
  infoListCard: {
    marginVertical: spacing.xs,
  },
  infoListRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoListIconBox: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoListTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  infoListSub: {
    ...typography.caption,
    marginTop: 2,
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyText: {
    ...typography.body,
    color: colors.textMuted,
  },
  errorBanner: {
    marginBottom: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
    backgroundColor: '#FEF2F2',
  },
  errorBannerTitle: {
    ...typography.subtitle,
    color: colors.danger,
    fontSize: 14,
  },
  errorBannerMsg: {
    ...typography.caption,
    color: colors.text,
  },
  errorBannerUrl: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 4,
    fontSize: 11,
  },
  retryConnBtn: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    backgroundColor: colors.danger,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  retryConnText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
  },
});
