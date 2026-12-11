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
import { useNonTeaching } from '../context/NonTeachingContext';
import { useAuth } from '../../../context/AuthContext';
import { nonTeachingApi } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import StaffPunchCard from '../components/StaffPunchCard';
import MetricGridCard from '../components/MetricGridCard';
import OptionSheetModal from '../components/OptionSheetModal';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function nextTaskStatus(cur) {
  if (cur === 'Completed') return 'In Progress';
  if (cur === 'Pending') return 'In Progress';
  return 'Completed';
}

function priorityVariant(p) {
  const v = String(p || '').toLowerCase();
  if (v === 'urgent' || v === 'high') return 'danger';
  if (v === 'medium') return 'warning';
  return 'info';
}

export default function NonTeachingHomeScreen({ navigation }) {
  const { user } = useAuth();
  const {
    profile,
    campuses,
    selectedCampus,
    setSelectedCampus,
    todayAttendance,
    setTodayAttendance,
    unreadNotifications,
    refreshContext,
  } = useNonTeaching();

  const [tasks, setTasks] = useState([]);
  const [leaveBalances, setLeaveBalances] = useState([]);
  const [leaveHistory, setLeaveHistory] = useState([]);
  const [attMetrics, setAttMetrics] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);
  const [campusSheetOpen, setCampusSheetOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const results = await Promise.allSettled([
        nonTeachingApi.getMyTasks(),
        nonTeachingApi.getLeaveHistory(),
        nonTeachingApi.getMyAttendanceHistory('month'),
        nonTeachingApi.getAnnouncements(selectedCampus?.id),
      ]);

      const tasksRes = results[0].status === 'fulfilled' ? results[0].value : null;
      const leaveRes = results[1].status === 'fulfilled' ? results[1].value : null;
      const attRes = results[2].status === 'fulfilled' ? results[2].value : null;
      const annRes = results[3].status === 'fulfilled' ? results[3].value : null;

      setTasks(Array.isArray(tasksRes?.data) ? tasksRes.data : []);
      const lData = leaveRes?.data || {};
      setLeaveBalances(Array.isArray(lData.balances) ? lData.balances : Array.isArray(lData.balance) ? lData.balance : []);
      setLeaveHistory(Array.isArray(lData.history) ? lData.history : []);
      setAttMetrics(attRes?.data?.metrics || attRes?.data?.Metrics || null);
      setAnnouncements(Array.isArray(annRes?.data) ? annRes.data.slice(0, 3) : []);
    } catch (err) {
      console.warn('NonTeaching dashboard load error:', err?.message || err);
    }
  }, [selectedCampus?.id]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshContext(), loadDashboard()]);
    setRefreshing(false);
  };

  const handlePunchIn = async () => {
    setPunchLoading(true);
    try {
      const res = await nonTeachingApi.punchIn();
      setTodayAttendance(res.data);
      Alert.alert('Punched In', 'Your shift check-in has been recorded.');
    } catch (err) {
      Alert.alert('Check-In Failed', err.message);
    } finally {
      setPunchLoading(false);
    }
  };

  const handlePunchOut = async () => {
    setPunchLoading(true);
    try {
      const res = await nonTeachingApi.punchOut();
      setTodayAttendance(res.data);
      Alert.alert('Punched Out', 'Your shift check-out has been recorded.');
    } catch (err) {
      Alert.alert('Check-Out Failed', err.message);
    } finally {
      setPunchLoading(false);
    }
  };

  const handleToggleTask = async (task) => {
    const next = nextTaskStatus(task.status);
    try {
      const res = await nonTeachingApi.updateTaskStatus(task.id, next);
      if (Array.isArray(res?.data)) setTasks(res.data);
    } catch (err) {
      Alert.alert('Update Failed', err.message);
    }
  };

  const activeTasksCount = useMemo(() => tasks.filter((t) => t.status !== 'Completed').length, [tasks]);
  const pendingTasksCount = useMemo(() => tasks.filter((t) => t.status === 'Pending').length, [tasks]);
  const completedTasksCount = useMemo(() => tasks.filter((t) => t.status === 'Completed').length, [tasks]);
  const pendingLeavesCount = useMemo(() => leaveHistory.filter((l) => l.status === 'Pending').length, [leaveHistory]);
  const totalLeaveRemaining = useMemo(
    () => leaveBalances.reduce((s, b) => s + Number(b.remaining ?? b.annualQuota ?? 0), 0),
    [leaveBalances]
  );

  const displayName =
    profile?.fullName ||
    profile?.name ||
    user?.name ||
    'Operations Staff';

  const quickActions = [
    { id: 'dept', title: 'Dept Portal', sub: profile?.department || 'Operations', icon: 'business-outline', color: colors.primary, route: 'NonTeachingDepartment' },
    { id: 'support', title: 'Helpdesk', sub: 'Raise Ticket', icon: 'help-buoy-outline', color: colors.warning, route: 'NonTeachingSupport' },
    { id: 'payslip', title: 'Salary & Slips', sub: 'Monthly Pay', icon: 'wallet-outline', color: colors.success, route: 'NonTeachingPayslips' },
    { id: 'enq', title: 'Front Desk', sub: 'Enquiries', icon: 'call-outline', color: colors.secondary, route: 'NonTeachingEnquiries' },
    { id: 'notices', title: 'Circulars', sub: `${announcements.length} Notices`, icon: 'megaphone-outline', color: '#7C3AED', route: 'NonTeachingAnnouncements' },
    { id: 'tasks', title: 'Work Orders', sub: `${activeTasksCount} Active`, icon: 'list-outline', color: colors.primary, route: 'TasksTab' },
  ];

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      {/* Hero Banner */}
      <Card style={styles.heroCard} padding={spacing.md}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>
              {getGreeting()}, {displayName}
            </Text>
            <Text style={styles.subInfo}>
              ID: {profile?.employeeId || user?.identifier || '--'} • {profile?.designation || 'Non-Teaching Staff'}
            </Text>
            <Text style={styles.deptLine}>
              {profile?.department || 'Administration'} • {selectedCampus?.name || profile?.campusName || 'Main Campus'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.notifBtn}
            onPress={() => navigation.navigate('NonTeachingNotifications')}
          >
            <Ionicons name="notifications-outline" size={20} color={colors.white} />
            {unreadNotifications > 0 ? (
              <View style={styles.notifDot}>
                <Text style={styles.notifDotText}>{unreadNotifications}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.campusPill} onPress={() => setCampusSheetOpen(true)}>
          <Ionicons name="location-outline" size={14} color={colors.white} />
          <Text style={styles.campusPillText} numberOfLines={1}>
            Campus: {selectedCampus?.name || profile?.campusName || 'Main Campus (HQ)'}
          </Text>
          <Ionicons name="chevron-down" size={14} color={colors.white} />
        </TouchableOpacity>
      </Card>

      {/* Biometric Punch Card */}
      <StaffPunchCard
        todayData={todayAttendance}
        shiftLabel={profile?.shift}
        loading={punchLoading}
        onPunchIn={handlePunchIn}
        onPunchOut={handlePunchOut}
        onRegularize={() => navigation.navigate('AttendanceTab')}
      />

      {/* KPI Grid (2x2 wrapped, zero horizontal scroll) */}
      <View style={styles.kpiGrid}>
        <View style={styles.kpiCell}>
          <MetricGridCard
            title="My Attendance"
            value={attMetrics ? `${attMetrics.attendancePercentage}%` : '--'}
            subtitle={attMetrics?.presentDays || 'This Month'}
            icon="checkmark-circle-outline"
            color={colors.success}
            onPress={() => navigation.navigate('AttendanceTab')}
          />
        </View>
        <View style={styles.kpiCell}>
          <MetricGridCard
            title="Leave Balance"
            value={`${totalLeaveRemaining}d`}
            subtitle={`${pendingLeavesCount} Pending`}
            icon="calendar-outline"
            color={colors.secondary}
            onPress={() => navigation.navigate('LeaveTab')}
          />
        </View>
        <View style={styles.kpiCell}>
          <MetricGridCard
            title="Pending Tasks"
            value={pendingTasksCount}
            subtitle={`${activeTasksCount} Active total`}
            icon="alert-circle-outline"
            color={colors.warning}
            onPress={() => navigation.navigate('TasksTab')}
          />
        </View>
        <View style={styles.kpiCell}>
          <MetricGridCard
            title="Done Tasks"
            value={completedTasksCount}
            subtitle="Closed work orders"
            icon="checkmark-done-outline"
            color={colors.primary}
            onPress={() => navigation.navigate('TasksTab')}
          />
        </View>
      </View>

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Modules</Text>
      <View style={styles.actionGrid}>
        {quickActions.map((act) => (
          <Card
            key={act.id}
            style={styles.actionCard}
            padding={spacing.md}
            onPress={() => navigation.navigate(act.route)}
          >
            <View style={[styles.actionIcon, { backgroundColor: act.color + '1A' }]}>
              <Ionicons name={act.icon} size={18} color={act.color} />
            </View>
            <Text style={styles.actionTitle} numberOfLines={1}>{act.title}</Text>
            <Text style={styles.actionSub} numberOfLines={1}>{act.sub}</Text>
          </Card>
        ))}
      </View>

      {/* Priority Tasks */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Priority Work Orders ({tasks.length})</Text>
        <TouchableOpacity onPress={() => navigation.navigate('TasksTab')}>
          <Text style={styles.linkText}>View All</Text>
        </TouchableOpacity>
      </View>

      {tasks.slice(0, 3).map((t) => (
        <Card key={t.id} style={styles.taskCard} padding={spacing.md}>
          <View style={styles.taskRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.taskBadges}>
                <Badge text={t.priority || 'Medium'} variant={priorityVariant(t.priority)} />
                <Text style={styles.taskCat}>{t.category}</Text>
              </View>
              <Text style={styles.taskTitle}>{t.title}</Text>
              <Text style={styles.taskMeta}>Due: {t.dueDate || 'TBA'}</Text>
            </View>
            <TouchableOpacity
              style={[
                styles.statusBtn,
                t.status === 'Completed'
                  ? styles.statusDone
                  : t.status === 'In Progress'
                  ? styles.statusProg
                  : styles.statusPend,
              ]}
              onPress={() => handleToggleTask(t)}
            >
              <Text style={styles.statusBtnText}>{t.status}</Text>
            </TouchableOpacity>
          </View>
        </Card>
      ))}

      {/* Announcements Preview */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Circulars & Notices</Text>
        <TouchableOpacity onPress={() => navigation.navigate('NonTeachingAnnouncements')}>
          <Text style={styles.linkText}>All Notices</Text>
        </TouchableOpacity>
      </View>
      {announcements.map((ann) => (
        <Card
          key={ann.id}
          style={styles.noticeCard}
          padding={spacing.md}
          onPress={() => navigation.navigate('NonTeachingAnnouncements')}
        >
          <View style={styles.noticeTop}>
            <Badge text={ann.category || 'Administrative'} variant="info" />
            <Text style={styles.noticeDate}>{ann.date}</Text>
          </View>
          <Text style={styles.noticeTitle}>{ann.title}</Text>
          <Text style={styles.noticeBody} numberOfLines={2}>
            {ann.content}
          </Text>
        </Card>
      ))}

      <OptionSheetModal
        visible={campusSheetOpen}
        title="Switch Active Campus"
        options={campuses.map((c) => ({ label: c.name, subtitle: c.code, value: c.id, raw: c }))}
        selectedValue={selectedCampus?.id}
        onSelect={(item) => setSelectedCampus(item.raw)}
        onClose={() => setCampusSheetOpen(false)}
        searchable={false}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  heroCard: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
  },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  greeting: { fontSize: 19, fontWeight: '800', color: colors.white },
  subInfo: { ...typography.caption, color: colors.primaryLight, marginTop: 3 },
  deptLine: { ...typography.caption, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  notifBtn: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDotText: { fontSize: 10, fontWeight: '700', color: colors.white },
  campusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: borderRadius.md,
  },
  campusPillText: { flex: 1, color: colors.white, fontSize: 12, fontWeight: '600' },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -spacing.xs,
    marginBottom: spacing.xs,
  },
  kpiCell: { width: '50%', paddingHorizontal: spacing.xs, marginBottom: spacing.sm },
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
    marginBottom: spacing.sm,
  },
  linkText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  actionCard: {
    width: '48.6%',
    marginVertical: 5,
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  actionTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  actionSub: { ...typography.caption, color: colors.textSecondary, fontSize: 12, marginTop: 3 },
  taskCard: { marginBottom: spacing.sm },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  taskBadges: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: 4 },
  taskCat: { ...typography.caption, color: colors.textSecondary, fontSize: 11 },
  taskTitle: { ...typography.body, fontWeight: '700', color: colors.text },
  taskMeta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  statusBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  statusPend: { backgroundColor: colors.warningLight },
  statusProg: { backgroundColor: colors.secondaryLight },
  statusDone: { backgroundColor: colors.successLight },
  statusBtnText: { fontSize: 11, fontWeight: '700', color: colors.text },
  noticeCard: { marginBottom: spacing.sm },
  noticeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  noticeDate: { ...typography.caption, color: colors.textMuted },
  noticeTitle: { ...typography.subtitle, fontSize: 14, color: colors.text, marginBottom: 4 },
  noticeBody: { ...typography.caption, color: colors.textSecondary, lineHeight: 18 },
});
