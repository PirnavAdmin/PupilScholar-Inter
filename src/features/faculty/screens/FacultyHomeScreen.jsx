import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import SelfPunchCard from '../components/SelfPunchCard';
import KpiStatCard from '../components/KpiStatCard';
import AcademicContextModal from '../components/AcademicContextModal';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { useAuth } from '../../../context/AuthContext';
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
  const m = parts[1];
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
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

export default function FacultyHomeScreen({ navigation }) {
  const { user } = useAuth();
  const {
    staffId,
    profile,
    selectedCampus,
    selectedBoard,
    selectedAcademicYear,
    todayAttendance,
    setTodayAttendance,
    unreadNotifications,
    refreshFacultyContext,
  } = useFaculty();

  const [slots, setSlots] = useState([]);
  const [duties, setDuties] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [exams, setExams] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);
  const [contextModalVisible, setContextModalVisible] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const results = await Promise.allSettled([
        staffId ? facultyApi.getTimetable(staffId) : Promise.resolve({ data: [] }),
        facultyApi.getExamDuties(staffId),
        facultyApi.getEvaluations(staffId),
        facultyApi.getHolidays(),
        facultyApi.getExaminations(),
      ]);
      const ttRes = results[0].status === 'fulfilled' ? results[0].value : null;
      const dutyRes = results[1].status === 'fulfilled' ? results[1].value : null;
      const evalRes = results[2].status === 'fulfilled' ? results[2].value : null;
      const holRes = results[3].status === 'fulfilled' ? results[3].value : null;
      const examRes = results[4].status === 'fulfilled' ? results[4].value : null;

      setSlots(Array.isArray(ttRes?.data) ? ttRes.data : []);
      setDuties(Array.isArray(dutyRes?.data) ? dutyRes.data : []);
      setEvaluations(Array.isArray(evalRes?.data) ? evalRes.data : []);
      setHolidays(Array.isArray(holRes?.data) ? holRes.data.slice(0, 3) : []);
      setExams(Array.isArray(examRes?.data) ? examRes.data.slice(0, 3) : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load faculty dashboard.');
    }
  }, [staffId]);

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

  const sectionsCount = useMemo(() => {
    return new Set(slots.map((s) => s.sectionId || s.sectionName).filter(Boolean)).size;
  }, [slots]);

  const quickActions = [
    { id: 'att', title: 'Mark Attendance', sub: 'Daily Roll Call', icon: 'checkbox-outline', color: colors.success, screen: 'AttendanceTab' },
    { id: 'marks', title: 'Marks Entry', sub: 'Scores & Drafts', icon: 'create-outline', color: colors.warning, screen: 'MarksTab' },
    { id: 'tt', title: 'My Timetable', sub: `${todayLectures.length} Today`, icon: 'time-outline', color: colors.primary, screen: 'ClassesTab' },
    { id: 'leave', title: 'Staff Leave', sub: 'Apply & Balance', icon: 'calendar-outline', color: colors.secondary, screen: 'FacultyLeave' },
    { id: 'duty', title: 'Exam Duties', sub: `${duties.length} Allotted`, icon: 'ribbon-outline', color: '#7C3AED', screen: 'FacultyExamDuties' },
    { id: 'pay', title: 'Salary & Claims', sub: 'Payslips & Bills', icon: 'wallet-outline', color: colors.success, screen: 'FacultyPayslips' },
  ];

  const displayName = profile?.fullName || user?.name || 'Teaching Staff';
  const empCode = profile?.employeeId || user?.identifier || '--';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Welcome & Context Banner */}
      <Card style={styles.bannerCard} padding={spacing.md}>
        <View style={styles.bannerTop}>
          <View style={styles.avatarCircle}>
            <Ionicons name="school" size={26} color={colors.white} />
          </View>
          <View style={styles.bannerInfo}>
            <Text style={styles.greetingText}>{getGreeting()},</Text>
            <Text style={styles.facultyName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.roleMeta} numberOfLines={1}>
              {profile?.designation || 'Faculty'} • {empCode}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('FacultyNotifications')}
            style={styles.bellBtn}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.white} />
            {unreadNotifications > 0 && <View style={styles.dotBadge} />}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.contextPill}
          onPress={() => setContextModalVisible(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="business-outline" size={14} color={colors.primaryLight} />
          <Text style={styles.contextPillText} numberOfLines={1}>
            {selectedCampus?.code || 'MAIN'} • {selectedBoard?.code || 'BIEAP'} • {selectedAcademicYear?.name || '2026-2027'}
          </Text>
          <Ionicons name="chevron-down" size={14} color={colors.primaryLight} />
        </TouchableOpacity>
      </Card>

      {/* Self Attendance Check-In / Check-Out */}
      <SelfPunchCard
        attendance={todayAttendance}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        onRegularize={() => navigation.navigate('FacultyMyAttendance')}
        loading={punchLoading}
      />

      {/* 2x2 KPI Overview */}
      <Text style={styles.sectionTitle}>Academic Snapshot</Text>
      <View style={styles.kpiGrid}>
        <KpiStatCard
          title="Today's Lectures"
          value={todayLectures.length}
          subtitle={`${slots.length} / week`}
          icon="time-outline"
          color={colors.primary}
          onPress={() => navigation.navigate('ClassesTab')}
        />
        <KpiStatCard
          title="My Sections"
          value={sectionsCount}
          subtitle={profile?.department || 'Mathematics'}
          icon="people-outline"
          color={colors.success}
          onPress={() => navigation.navigate('AttendanceTab')}
        />
        <KpiStatCard
          title="Evaluations"
          value={evaluations.length}
          subtitle="Marks Ledger"
          icon="document-text-outline"
          color={colors.warning}
          onPress={() => navigation.navigate('MarksTab')}
        />
        <KpiStatCard
          title="Exam Duties"
          value={duties.length}
          subtitle="Invigilation"
          icon="ribbon-outline"
          color={colors.secondary}
          onPress={() => navigation.navigate('FacultyExamDuties')}
        />
      </View>

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionGrid}>
        {quickActions.map((item) => (
          <Card
            key={item.id}
            style={styles.actionCard}
            padding={spacing.md}
            onPress={() => navigation.navigate(item.screen)}
          >
            <View style={[styles.actionIconBox, { backgroundColor: item.color + '1A' }]}>
              <Ionicons name={item.icon} size={20} color={item.color} />
            </View>
            <Text style={styles.actionTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.actionSub} numberOfLines={1}>
              {item.sub}
            </Text>
          </Card>
        ))}
      </View>

      {/* Today's Lecture Schedule */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today's Lectures ({todayLectures.length})</Text>
        <TouchableOpacity onPress={() => navigation.navigate('ClassesTab')}>
          <Text style={styles.linkText}>Full Timetable</Text>
        </TouchableOpacity>
      </View>

      {todayLectures.length === 0 ? (
        <Card padding={spacing.md}>
          <View style={styles.emptyRow}>
            <Ionicons name="calendar-clear-outline" size={20} color={colors.textMuted} />
            <Text style={styles.emptyText}>No lectures scheduled for today.</Text>
          </View>
        </Card>
      ) : (
        todayLectures.map((slot, idx) => {
          const st = getLectureState(slot.startTime, slot.endTime);
          return (
            <Card
              key={slot.id || idx}
              style={styles.lectureCard}
              padding={spacing.md}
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
                {slot.groupName ? `${slot.groupName} • ` : ''}
                {slot.sectionName} • {slot.roomName || 'Room TBA'}
              </Text>
            </Card>
          );
        })
      )}

      {/* Upcoming Holidays */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Upcoming Holidays</Text>
        <TouchableOpacity onPress={() => navigation.navigate('FacultyHolidays')}>
          <Text style={styles.linkText}>View All</Text>
        </TouchableOpacity>
      </View>
      {holidays.map((h, idx) => (
        <Card key={h.id || idx} style={styles.infoListCard} padding={spacing.md}>
          <View style={styles.infoListRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoListTitle}>{h.holidayName}</Text>
              <Text style={styles.infoListSub}>
                {h.startDate} • {h.holidayType}
              </Text>
            </View>
            <Badge text={h.lifecycleStatus || 'Upcoming'} variant="info" />
          </View>
        </Card>
      ))}

      {/* Upcoming Examinations */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Upcoming Examinations</Text>
        <TouchableOpacity onPress={() => navigation.navigate('FacultyExamDuties')}>
          <Text style={styles.linkText}>Exam Duties</Text>
        </TouchableOpacity>
      </View>
      {exams.map((ex, idx) => (
        <Card key={ex.examinationId || idx} style={styles.infoListCard} padding={spacing.md}>
          <View style={styles.infoListRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoListTitle}>{ex.examName}</Text>
              <Text style={styles.infoListSub}>
                {ex.examCode} • {ex.startDate || 'Scheduled'}
              </Text>
            </View>
            <Badge text={ex.examMode || 'REGULAR'} variant="neutral" />
          </View>
        </Card>
      ))}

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
    marginBottom: spacing.md,
  },
  bannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  bannerInfo: {
    flex: 1,
  },
  greetingText: {
    fontSize: 12,
    color: colors.primaryLight,
  },
  facultyName: {
    ...typography.title,
    color: colors.white,
    fontWeight: '700',
  },
  roleMeta: {
    fontSize: 12,
    color: colors.primaryLight,
    marginTop: 2,
  },
  bellBtn: {
    padding: spacing.xs,
    position: 'relative',
  },
  dotBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.success,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  contextPill: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryDark,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  contextPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.white,
    maxWidth: '88%',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondary,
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
  },
  actionCard: {
    width: '48.2%',
    marginVertical: spacing.xs,
  },
  actionIconBox: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs + 2,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  actionSub: {
    ...typography.caption,
    marginTop: 2,
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    ...typography.subtitle,
  },
  lectureCard: {
    marginBottom: spacing.xs + 2,
  },
  lectureTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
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
    color: colors.textSecondary,
    marginTop: 2,
  },
  infoListCard: {
    marginBottom: spacing.xs + 2,
  },
  infoListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoListTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  infoListSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
