import React, { useState, useCallback } from 'react';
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
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import SelfPunchCard from '../components/SelfPunchCard';
import KpiStatCard from '../components/KpiStatCard';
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

export default function FacultyMyAttendanceScreen() {
  const { todayAttendance, setTodayAttendance } = useFaculty();
  const [period, setPeriod] = useState('week');
  const [logs, setLogs] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);

  // Regularization Modal
  const [regLog, setRegLog] = useState(null);
  const [regType, setRegType] = useState(REG_TYPES[0]);
  const [reqInTime, setReqInTime] = useState('');
  const [reqOutTime, setReqOutTime] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
    setRegLog(log);
    setRegType(
      log.status === 'Missed Checkout'
        ? 'Missed Checkout'
        : log.status === 'Late'
        ? 'Late Attendance'
        : 'Absent'
    );
    setReqInTime('');
    setReqOutTime('');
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
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <SelfPunchCard
          attendance={todayAttendance}
          onCheckIn={handleCheckIn}
          onCheckOut={handleCheckOut}
          onRegularize={() =>
            openRegularize({
              rawDate: new Date().toISOString().split('T')[0],
              date: 'Today',
              status: 'Missed Checkout',
              inTime: todayAttendance?.inTime || '--',
              outTime: '--',
            })
          }
          loading={punchLoading}
        />

        <View style={styles.kpiGrid}>
          <KpiStatCard title="Working Days" value={metrics.workingDays || '--'} subtitle={metrics.workingDaysSub} icon="calendar-outline" color={colors.primary} />
          <KpiStatCard title="Present Days" value={metrics.presentDays || '--'} subtitle={metrics.presentDaysSub} icon="checkmark-circle-outline" color={colors.success} />
          <KpiStatCard title="Approved Leaves" value={metrics.leaves || '--'} subtitle={metrics.leavesSub} icon="briefcase-outline" color="#7C3AED" />
          <KpiStatCard title="Absent & LOP" value={metrics.absentDays || '--'} subtitle={metrics.absentDaysSub} icon="close-circle-outline" color={colors.danger} />
        </View>

        <Text style={styles.sectionTitle}>Biometric & Punch Logs</Text>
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

        {logs.map((log, idx) => (
          <Card key={log.id || idx} style={styles.logCard} padding={spacing.md}>
            <View style={styles.logTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.logDate}>
                  {log.day} • {log.date}
                </Text>
                <Text style={styles.logShift}>{log.shift}</Text>
              </View>
              <Badge text={log.status} variant={logBadgeVariant(log.status)} />
            </View>

            <View style={styles.timesRow}>
              <Text style={styles.timeText}>In: {log.inTime || '--'}</Text>
              <Text style={styles.timeText}>Out: {log.outTime || '--'}</Text>
              <Text style={styles.timeText}>Hrs: {log.hours || '--'}</Text>
            </View>

            {log.regularizationState ? (
              <Badge text={`Regularization: ${log.regularizationState}`} variant="info" style={{ marginTop: spacing.xs }} />
            ) : log.canRegularize ? (
              <Button
                title="Regularize"
                variant="outline"
                size="sm"
                style={{ marginTop: spacing.sm }}
                onPress={() => openRegularize(log)}
              />
            ) : null}
          </Card>
        ))}
      </ScrollView>

      {/* Regularization Modal */}
      <Modal visible={Boolean(regLog)} transparent animationType="slide" onRequestClose={() => setRegLog(null)}>
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Attendance Regularization</Text>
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
        </View>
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
  logCard: { marginBottom: spacing.xs + 2 },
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
});
