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
import { useNonTeaching } from '../context/NonTeachingContext';
import { nonTeachingApi } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import StaffPunchCard from '../components/StaffPunchCard';
import MetricGridCard from '../components/MetricGridCard';
import OptionSheetModal from '../components/OptionSheetModal';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const PERIODS = [
  { label: 'This Week', value: 'week' },
  { label: 'Last Week', value: 'last_week' },
  { label: 'This Month', value: 'month' },
  { label: 'Last Month', value: 'last_month' },
];

const REG_TYPES = [
  { label: 'Late Arrival Exemption', value: 'Late Arrival Exemption' },
  { label: 'Missed Check-Out', value: 'Missed Check-Out' },
  { label: 'Missed Check-In', value: 'Missed Check-In' },
  { label: 'Official On-Duty / Errand', value: 'Official On-Duty' },
];

function statusVariant(status) {
  const clean = String(status || '').toLowerCase();
  if (clean === 'present') return 'success';
  if (clean === 'late') return 'warning';
  if (clean === 'leave') return 'info';
  return 'danger';
}

export default function NonTeachingMyAttendanceScreen() {
  const { profile, todayAttendance, setTodayAttendance } = useNonTeaching();
  const [period, setPeriod] = useState('month');
  const [metrics, setMetrics] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);

  // Regularize modal state
  const [regModal, setRegModal] = useState(null);
  const [regType, setRegType] = useState('Late Arrival Exemption');
  const [regTypeSheetOpen, setRegTypeSheetOpen] = useState(false);
  const [regReason, setRegReason] = useState('');
  const [submittingReg, setSubmittingReg] = useState(false);

  const loadHistory = useCallback(async () => {
    try {
      const [todayRes, histRes] = await Promise.all([
        nonTeachingApi.getTodayStatus(),
        nonTeachingApi.getMyAttendanceHistory(period),
      ]);
      if (todayRes?.data) setTodayAttendance(todayRes.data);
      const data = histRes?.data || {};
      setMetrics(data.metrics || null);
      setLogs(Array.isArray(data.logs) ? data.logs : []);
    } catch (err) {
      console.warn('Attendance load failed:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period, setTodayAttendance]);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const handlePunch = async (dir) => {
    setPunchLoading(true);
    try {
      const res = dir === 'in' ? await nonTeachingApi.punchIn() : await nonTeachingApi.punchOut();
      setTodayAttendance(res.data);
      Alert.alert(dir === 'in' ? 'Punched In' : 'Punched Out', 'Shift attendance recorded.');
    } catch (err) {
      Alert.alert('Punch Failed', err.message);
    } finally {
      setPunchLoading(false);
    }
  };

  const openRegularize = (logRow) => {
    setRegModal({
      attendanceDate: logRow?.rawDate || new Date().toISOString().split('T')[0],
      displayDate: logRow?.date || 'Today',
    });
    setRegReason('');
  };

  const handleSubmitReg = async () => {
    if (!regReason.trim()) {
      Alert.alert('Reason Required', 'Please provide a justification for attendance regularization.');
      return;
    }
    setSubmittingReg(true);
    try {
      await nonTeachingApi.submitRegularization({
        attendanceDate: regModal.attendanceDate,
        regularizationType: regType,
        reason: regReason.trim(),
      });
      Alert.alert('Submitted', 'Regularization request sent for Administrative Officer approval.');
      setRegModal(null);
      loadHistory();
    } catch (err) {
      Alert.alert('Submission Failed', err?.message || 'Unable to submit regularization.');
    } finally {
      setSubmittingReg(false);
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadHistory();
            }}
          />
        }
      >
        <StaffPunchCard
          todayData={todayAttendance}
          shiftLabel={profile?.shift}
          loading={punchLoading}
          onPunchIn={() => handlePunch('in')}
          onPunchOut={() => handlePunch('out')}
          onRegularize={() => openRegularize(null)}
        />

        {/* Period Chips */}
        <View style={styles.chipWrap}>
          {PERIODS.map((p) => {
            const active = period === p.value;
            return (
              <TouchableOpacity
                key={p.value}
                onPress={() => setPeriod(p.value)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{p.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Metrics Grid */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCell}>
            <MetricGridCard
              title="Attendance"
              value={metrics ? `${metrics.attendancePercentage}%` : '--'}
              subtitle={metrics?.workingDays || 'Working days'}
              icon="pie-chart-outline"
              color={colors.primary}
            />
          </View>
          <View style={styles.kpiCell}>
            <MetricGridCard
              title="Present"
              value={metrics?.presentDays || '--'}
              subtitle="Recorded shifts"
              icon="checkmark-circle-outline"
              color={colors.success}
            />
          </View>
          <View style={styles.kpiCell}>
            <MetricGridCard
              title="Leaves"
              value={metrics?.leaves || '--'}
              subtitle="Approved off"
              icon="calendar-outline"
              color={colors.secondary}
            />
          </View>
          <View style={styles.kpiCell}>
            <MetricGridCard
              title="Absent"
              value={metrics?.absentDays || '--'}
              subtitle="Unmarked days"
              icon="alert-circle-outline"
              color={colors.danger}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Daily Shift Register ({logs.length})</Text>

        {loading ? (
          <Card>
            <Text style={styles.emptyText}>Loading shift logs...</Text>
          </Card>
        ) : logs.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No biometric shift entries for this period.</Text>
          </Card>
        ) : (
          logs.map((row) => (
            <Card key={row.id || row.rawDate} style={styles.logCard}>
              <View style={styles.logTop}>
                <View>
                  <Text style={styles.logDate}>{row.date}</Text>
                  <Text style={styles.logShift}>{row.shift}</Text>
                </View>
                <Badge text={row.status} variant={statusVariant(row.status)} />
              </View>
              <View style={styles.logTimes}>
                <Text style={styles.timeItem}>In: {row.inTime}</Text>
                <Text style={styles.timeItem}>Out: {row.outTime}</Text>
                <Text style={styles.timeItem}>Hours: {row.hours}</Text>
              </View>
              {row.regularizationState ? (
                <Text style={styles.regNote}>Regularization: {row.regularizationState}</Text>
              ) : row.canRegularize ? (
                <Button
                  title="Request Regularization"
                  size="sm"
                  variant="outline"
                  onPress={() => openRegularize(row)}
                  style={{ marginTop: spacing.sm }}
                />
              ) : null}
            </Card>
          ))
        )}
      </ScrollView>

      {/* Regularize Modal */}
      <Modal visible={Boolean(regModal)} transparent animationType="slide" onRequestClose={() => setRegModal(null)}>
        <View style={styles.backdrop}>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Regularize Attendance</Text>
              <TouchableOpacity onPress={() => setRegModal(null)} style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.md }}>
              <Text style={styles.regDateText}>
                Date: {regModal?.displayDate} ({regModal?.attendanceDate})
              </Text>
              <TouchableOpacity style={styles.selectBox} onPress={() => setRegTypeSheetOpen(true)}>
                <Text style={styles.selectLabel}>Regularization Type</Text>
                <View style={styles.selectInner}>
                  <Text style={styles.selectVal}>{regType}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>
              <Input
                label="Reason / Remarks *"
                placeholder="Explain late arrival, missed biometric, or on-duty errand..."
                value={regReason}
                onChangeText={setRegReason}
                multiline
              />
              <Button
                title="Submit Regularization"
                onPress={handleSubmitReg}
                loading={submittingReg}
              />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      <OptionSheetModal
        visible={regTypeSheetOpen}
        title="Regularization Category"
        options={REG_TYPES}
        selectedValue={regType}
        onSelect={(item) => setRegType(item.value)}
        onClose={() => setRegTypeSheetOpen(false)}
        searchable={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  chip: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs, marginBottom: spacing.sm },
  kpiCell: { width: '50%', paddingHorizontal: spacing.xs, marginBottom: spacing.sm },
  sectionTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  logCard: { marginBottom: spacing.sm },
  logTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  logDate: { ...typography.body, fontWeight: '700', color: colors.text },
  logShift: { ...typography.caption, color: colors.textMuted },
  logTimes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
  },
  timeItem: { ...typography.caption, fontWeight: '600', color: colors.text },
  regNote: { ...typography.caption, color: colors.secondary, fontWeight: '600', marginTop: 6 },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '80%' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  sheetTitle: { ...typography.title, color: colors.text },
  regDateText: { ...typography.body, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  selectBox: {
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  selectLabel: { ...typography.caption, color: colors.textSecondary, marginBottom: 2 },
  selectInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  selectVal: { ...typography.body, fontWeight: '600', color: colors.text },
});
