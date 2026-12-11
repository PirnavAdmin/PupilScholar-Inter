import React, { useCallback, useState } from 'react';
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
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import wardenApi, { asArray } from '../services/wardenApi';
import { readVal, statusBadgeVariant, todayIsoDate } from '../utils/wardenHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function WardenMyAttendanceScreen() {
  const [period, setPeriod] = useState('month');
  const [today, setToday] = useState(null);
  const [history, setHistory] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reason, setReason] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        const [tRes, hRes, rRes] = await Promise.allSettled([
          wardenApi.getMyTodayStatus(),
          wardenApi.getMyAttendanceHistory(period),
          wardenApi.getMyRegularizations(),
        ]);
        if (tRes.status === 'fulfilled') setToday(tRes.value.data || null);
        if (hRes.status === 'fulfilled') setHistory(asArray(hRes.value.data));
        if (rRes.status === 'fulfilled') setRequests(asArray(rRes.value.data));
      } finally {
        setRefreshing(false);
      }
    },
    [period]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const hasCheckedIn = Boolean(today?.inTime || today?.InTime || today?.checkInTime);
  const hasCheckedOut = Boolean(today?.outTime || today?.OutTime || today?.checkOutTime);

  const handlePunch = async (kind) => {
    try {
      setBusy(true);
      if (kind === 'in') await wardenApi.punchIn();
      else await wardenApi.punchOut();
      await loadData(false);
      Alert.alert('Recorded', `Warden duty ${kind === 'in' ? 'check-in' : 'check-out'} recorded.`);
    } catch (err) {
      Alert.alert('Punch Failed', err?.message || 'Unable to complete punch action.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitCorrection = async () => {
    if (!reason.trim()) {
      Alert.alert('Reason Required', 'Please provide an attendance correction reason.');
      return;
    }
    try {
      setBusy(true);
      await wardenApi.submitRegularization({
        attendanceDate: todayIsoDate(),
        requestType: today?.isMissedCheckout
          ? 'Missed Checkout'
          : today?.isLate
            ? 'Late Attendance'
            : 'Absent',
        reason: reason.trim(),
      });
      setReason('');
      await loadData(false);
      Alert.alert('Submitted', 'Attendance correction request submitted for review.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to submit correction request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[colors.primary]}
        />
      }
    >
      {/* Today's Duty Punch */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.title}>Today's Hostel Duty</Text>
            <Text style={styles.subText}>
              Shift: {readVal(today, 'shiftName', 'shift', 'assignedShift')}
            </Text>
          </View>
          <Badge
            label={readVal(today, 'todayStatus', 'status', 'dutyStatus')}
            variant={hasCheckedIn ? 'success' : 'warning'}
          />
        </View>

        <View style={styles.punchBoxRow}>
          <View style={styles.punchSlot}>
            <Text style={styles.punchLabel}>Check-In</Text>
            <Text style={styles.punchValue}>{readVal(today, 'inTime', 'InTime', 'checkInTime')}</Text>
          </View>
          <View style={styles.punchSlot}>
            <Text style={styles.punchLabel}>Check-Out</Text>
            <Text style={styles.punchValue}>{readVal(today, 'outTime', 'OutTime', 'checkOutTime')}</Text>
          </View>
        </View>

        <View style={styles.btnRow}>
          <Button
            title="Check In"
            size="sm"
            disabled={busy || hasCheckedIn}
            onPress={() => handlePunch('in')}
            style={styles.flexOne}
          />
          <Button
            title="Check Out"
            size="sm"
            variant="outline"
            disabled={busy || !hasCheckedIn || hasCheckedOut}
            onPress={() => handlePunch('out')}
            style={styles.flexOne}
          />
        </View>
      </Card>

      {/* Correction Request */}
      <Card style={styles.card}>
        <Text style={styles.title}>Request Attendance Correction</Text>
        <Input
          placeholder="Explain missed check-in / check-out..."
          value={reason}
          onChangeText={setReason}
        />
        <Button
          title="Submit Correction"
          size="sm"
          disabled={busy}
          onPress={handleSubmitCorrection}
        />
      </Card>

      {/* History */}
      <View style={styles.chipWrap}>
        {[
          { key: 'week', label: 'This Week' },
          { key: 'month', label: 'This Month' },
          { key: 'last_month', label: 'Last Month' },
        ].map((p) => (
          <TouchableOpacity
            key={p.key}
            style={[styles.chip, period === p.key && styles.chipActive]}
            onPress={() => setPeriod(p.key)}
          >
            <Text style={[styles.chipText, period === p.key && styles.chipTextActive]}>
              {p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {history.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No duty attendance records for this period.</Text>
        </Card>
      ) : (
        history.map((row, idx) => (
          <Card key={row.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(row, 'date', 'displayDate', 'rawDate')}</Text>
                <Text style={styles.subText}>
                  In: {readVal(row, 'inTime', 'checkIn')} • Out: {readVal(row, 'outTime', 'checkOut')} •{' '}
                  {readVal(row, 'hours', 'hoursWorked')} hrs
                </Text>
              </View>
              <Badge
                label={readVal(row, 'status')}
                variant={statusBadgeVariant(row.status)}
              />
            </View>
          </Card>
        ))
      )}

      {requests.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Correction Requests</Text>
          {requests.map((req, idx) => (
            <Card key={req.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(req, 'date', 'attendanceDate')}</Text>
                  <Text style={styles.subText}>{readVal(req, 'reason')}</Text>
                </View>
                <Badge
                  label={readVal(req, 'status')}
                  variant={statusBadgeVariant(req.status)}
                />
              </View>
            </Card>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  punchBoxRow: { flexDirection: 'row', gap: spacing.sm },
  punchSlot: {
    flex: 1,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  punchLabel: { ...typography.caption, color: colors.textMuted },
  punchValue: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  sectionTitle: { ...typography.title, fontSize: 15, color: colors.text, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
