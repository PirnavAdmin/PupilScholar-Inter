import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import SelfPunchCard from '../components/SelfPunchCard';
import KpiStatCard from '../components/KpiStatCard';
import Cms3DIcon from '../components/Cms3DIcon';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const PERIOD_FILTERS = [
  { key: 'week', label: 'Week' },
  { key: 'last_week', label: 'Last Week' },
  { key: 'month', label: 'Month' },
  { key: 'last_month', label: 'Last Month' },
];

const REG_TYPES = ['Late Attendance', 'Missed Checkout', 'Absent'];

function logBadgeVariant(status) {
  const s = String(status || '').toLowerCase();
  if (s.includes('present')) return 'success';
  if (s.includes('late') || s.includes('half')) return 'warning';
  if (s.includes('absent') || s.includes('missed')) return 'danger';
  if (s.includes('leave') || s.includes('holiday')) return 'info';
  return 'neutral';
}

function parseClockToMinutes(timeStr) {
  if (!timeStr) return null;
  const s = String(timeStr).trim().toUpperCase();
  const isoMatch = s.match(/T(\d{2}):(\d{2})/);
  if (isoMatch) return parseInt(isoMatch[1], 10) * 60 + parseInt(isoMatch[2], 10);
  const m = s.match(/(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/);
  if (!m) return null;
  let hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (m[3] === 'PM' && hh < 12) hh += 12;
  if (m[3] === 'AM' && hh === 12) hh = 0;
  return hh * 60 + mm;
}

function formatDurationMinutes(mins) {
  if (mins === null || mins < 0) return '--';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export default function FacultyMyAttendanceScreen() {
  const insets = useSafeAreaInsets();
  const { todayAttendance, setTodayAttendance } = useFaculty();
  const [period, setPeriod] = useState('week');
  const [logs, setLogs] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);
  const [liveHoursLabel, setLiveHoursLabel] = useState(null);

  // Regularization Modal
  const [regLog, setRegLog] = useState(null);
  const [regType, setRegType] = useState(REG_TYPES[0]);
  const [reqInTime, setReqInTime] = useState('');
  const [reqOutTime, setReqOutTime] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const updateTicker = () => {
      const inRaw = todayAttendance?.checkInTime || todayAttendance?.inTime;
      const outRaw = todayAttendance?.checkOutTime || todayAttendance?.outTime;
      const inMin = parseClockToMinutes(inRaw);
      if (inMin === null) {
        setLiveHoursLabel(null);
        return;
      }
      if (outRaw && outRaw !== '--' && outRaw !== '--:--') {
        const outMin = parseClockToMinutes(outRaw);
        setLiveHoursLabel(outMin !== null ? formatDurationMinutes(outMin - inMin) : null);
        return;
      }
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      setLiveHoursLabel(`${formatDurationMinutes(Math.max(0, nowMin - inMin))} (Active)`);
    };
    updateTicker();
    const timer = setInterval(updateTicker, 30000);
    return () => clearInterval(timer);
  }, [todayAttendance]);

  const loadData = useCallback(async () => {
    try {
      const [todayRes, histRes] = await Promise.all([
        facultyApi.getMyTodayStatus(),
        facultyApi.getMyAttendanceHistory(period),
      ]);
      if (todayRes.data) setTodayAttendance(todayRes.data);
      setLogs(Array.isArray(histRes.data?.logs) ? histRes.data.logs : []);
      setMetrics(histRes.data?.metrics || {});
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load attendance logs.');
    }
  }, [period, setTodayAttendance]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleCheckIn = async () => {
    setPunchLoading(true);
    try {
      const res = await facultyApi.punchIn();
      setTodayAttendance(res.data);
      await loadData();
      Alert.alert('Checked In', 'Campus entry recorded.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setPunchLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setPunchLoading(true);
    try {
      const res = await facultyApi.punchOut();
      setTodayAttendance(res.data);
      await loadData();
      Alert.alert('Checked Out', 'Campus exit recorded.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setPunchLoading(false);
    }
  };

  const openRegularize = (log) => {
    const rawDate = log.rawDate || log.attendanceDate || new Date().toISOString().split('T')[0];
    const target = new Date(rawDate);
    const today = new Date();
    const diffDays = Math.floor((today - target) / (1000 * 60 * 60 * 24));
    if (!Number.isNaN(diffDays) && diffDays > 30) {
      Alert.alert(
        'Cutoff Window Exceeded',
        'Attendance regularization is allowed only within 30 days of the attendance date.'
      );
      return;
    }
    setRegLog({ ...log, rawDate });
    setRegType(
      log.status === 'Missed Checkout'
        ? 'Missed Checkout'
        : log.status === 'Late'
        ? 'Late Attendance'
        : 'Absent'
    );
    const cleanTime = (v) => (!v || v === '--' || v === '--:--' ? '' : String(v));
    setReqInTime(cleanTime(log.inTime));
    setReqOutTime(cleanTime(log.outTime));
    setReason('');
  };

  const submitRegularization = async () => {
    if (reason.trim().length < 5) {
      Alert.alert('Validation', 'Please enter a reason of at least 5 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await facultyApi.submitRegularization({
        attendanceDate: regLog.rawDate || new Date().toISOString().split('T')[0],
        requestType: regType,
        requestedInTime: reqInTime || null,
        requestedOutTime: regType === 'Missed Checkout' ? null : reqOutTime || null,
        reason: reason.trim(),
      });
      setRegLog(null);
      await loadData();
      Alert.alert('Submitted', 'Regularization request sent for Admin approval.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.lg },
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <SelfPunchCard
          attendance={
            liveHoursLabel
              ? { ...todayAttendance, hoursWorked: todayAttendance?.hoursWorked || liveHoursLabel }
              : todayAttendance
          }
          onCheckIn={handleCheckIn}
          onCheckOut={handleCheckOut}
          onRegularize={() =>
            openRegularize({
              rawDate: new Date().toISOString().split('T')[0],
              date: 'Today',
              status: 'Missed Checkout',
              inTime: todayAttendance?.inTime || todayAttendance?.checkInTime || '--',
              outTime: '--',
            })
          }
          loading={punchLoading}
        />

        {liveHoursLabel ? (
          <View style={styles.liveTickerBar}>
            <Ionicons name="time-outline" size={16} color={colors.primary} />
            <Text style={styles.liveTickerText}>Today's Logged Working Hours: {liveHoursLabel}</Text>
          </View>
        ) : null}

        <View style={styles.kpiGrid}>
          <KpiStatCard title="Working Days" value={metrics.workingDays || '--'} subtitle={metrics.workingDaysSub} icon="calendar-outline" icon3d="staff-attendance" color={colors.primary} />
          <KpiStatCard title="Present Days" value={metrics.presentDays || '--'} subtitle={metrics.presentDaysSub} icon="checkmark-circle-outline" icon3d="results" color={colors.success} />
          <KpiStatCard title="Approved Leaves" value={metrics.leaves || '--'} subtitle={metrics.leavesSub} icon="briefcase-outline" icon3d="staff-leave" color="#7C3AED" />
          <KpiStatCard title="Absent & LOP Days" value={metrics.absentDays || '--'} subtitle={metrics.absentDaysSub} icon="close-circle-outline" icon3d="create-exam" color={colors.danger} />
        </View>

        {/* Unified Daily Attendance History Card */}
        <Card padding={spacing.md} style={{ marginTop: spacing.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.xs }}>
            <Cms3DIcon name="staff-attendance" size={22} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionTitle, { marginTop: 0 }]}>
                {PERIOD_FILTERS.find((f) => f.key === period)?.label || 'Attendance History'} ({logs.length})
              </Text>
              <Text style={styles.logShift}>
                Biometric Check-In History &amp; Daily Attendance Logs
              </Text>
            </View>
          </View>
          <View style={styles.periodRow}>
            {PERIOD_FILTERS.map((p) => {
              const active = period === p.key;
              return (
                <TouchableOpacity
                  key={p.key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setPeriod(p.key)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{p.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {logs.length === 0 ? (
            <Text style={styles.logShift}>No punch records found for this period.</Text>
          ) : (
            logs.map((log, idx) => {
              const inTime = log.inTime || log.checkInTime || '--';
              const outTime = log.outTime || log.checkOutTime || '--';
              const computedHrs =
                log.hours ||
                log.workingHours ||
                (() => {
                  const s = parseClockToMinutes(inTime);
                  const e = parseClockToMinutes(outTime);
                  return s !== null && e !== null ? formatDurationMinutes(e - s) : '--';
                })();
              const regStatus = String(log.regularizationState || '').toLowerCase();
              const regVariant = regStatus.includes('approv')
                ? 'success'
                : regStatus.includes('reject')
                ? 'danger'
                : 'info';
              const isLast = idx === logs.length - 1;
              return (
                <View key={log.id || idx} style={[styles.logRow, !isLast && styles.logDivider]}>
                  <View style={styles.logTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.logDate}>
                        {log.day} • {log.date}
                      </Text>
                      <Text style={styles.logShift}>
                        {log.holidayName ? `Holiday: ${log.holidayName}` : log.shift || 'Standard Shift'}
                      </Text>
                    </View>
                    <Badge text={log.status} variant={logBadgeVariant(log.status)} />
                  </View>

                  <View style={styles.timesRow}>
                    <Text style={styles.timeText}>In: {inTime}</Text>
                    <Text style={styles.timeText}>Out: {outTime}</Text>
                    <Text style={styles.timeText}>Hrs: {computedHrs}</Text>
                  </View>

                  {log.regularizationState ? (
                    <View style={{ marginTop: spacing.xs, gap: 4 }}>
                      <Badge text={`Regularization: ${log.regularizationState}`} variant={regVariant} />
                      {log.regularizationAdminRemarks ? (
                        <Text style={styles.adminRemarks}>
                          Admin Note: {log.regularizationAdminRemarks}
                        </Text>
                      ) : null}
                    </View>
                  ) : log.canRegularize ? (
                    <Button
                      title="Regularize"
                      variant="outline"
                      size="sm"
                      style={{ marginTop: spacing.sm }}
                      onPress={() => openRegularize(log)}
                    />
                  ) : null}
                </View>
              );
            })
          )}
        </Card>
      </ScrollView>

      {/* Regularization Modal */}
      <Modal visible={Boolean(regLog)} transparent animationType="slide" onRequestClose={() => setRegLog(null)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Attendance Regularization Request</Text>
              <TouchableOpacity onPress={() => setRegLog(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={styles.regMeta}>
                Date: {regLog?.date} • Recorded Status: {regLog?.status}
              </Text>

              <Text style={styles.fieldLbl}>Request Type</Text>
              <View style={styles.typeRow}>
                {REG_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.typeChip, regType === t && styles.typeChipActive]}
                    onPress={() => setRegType(t)}
                  >
                    <Text style={[styles.typeText, regType === t && styles.typeTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {regType !== 'Missed Checkout' && (
                <>
                  <Input label="Requested In-Time" placeholder="e.g. 08:30" value={reqInTime} onChangeText={setReqInTime} />
                  <Input label="Requested Out-Time" placeholder="e.g. 16:30" value={reqOutTime} onChangeText={setReqOutTime} />
                </>
              )}

              <Input
                label="Reason / Justification (min 5 chars)"
                placeholder="Explain late arrival or missed punch..."
                value={reason}
                onChangeText={setReason}
              />

              <Button
                title="Submit Regularization"
                variant="primary"
                loading={submitting}
                style={{ marginTop: spacing.sm }}
                onPress={submitRegularization}
              />
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: spacing.sm },
  sectionTitle: { ...typography.title, fontSize: 16, marginTop: spacing.xs, marginBottom: spacing.xs },
  periodRow: { flexDirection: 'row', gap: 6, marginBottom: spacing.md },
  chip: {
    flex: 1,
    paddingVertical: spacing.xs + 3,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  logRow: { paddingVertical: spacing.sm + 4 },
  logDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  logTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logDate: { fontSize: 14, fontWeight: '700', color: colors.text },
  logShift: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  timesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  timeText: { fontSize: 12, fontWeight: '600', color: colors.text },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '85%' },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { ...typography.title, fontSize: 17 },
  modalBody: { padding: spacing.md, paddingBottom: spacing.xl },
  regMeta: { fontSize: 13, fontWeight: '600', color: colors.primary, marginBottom: spacing.md },
  fieldLbl: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.sm },
  typeChip: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeText: { fontSize: 12, fontWeight: '600', color: colors.text },
  typeTextActive: { color: colors.white },
  liveTickerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    marginBottom: spacing.sm,
  },
  liveTickerText: { ...typography.caption, fontWeight: '700', color: colors.primary },
  adminRemarks: { ...typography.caption, color: colors.textSecondary, fontStyle: 'italic' },
});
