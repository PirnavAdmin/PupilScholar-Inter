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
import {
  formatDateShort,
  readVal,
  statusBadgeVariant,
  todayIsoDate,
} from '../utils/wardenHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function WardenMyLeavesScreen() {
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState([]);
  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [startDate, setStartDate] = useState(todayIsoDate);
  const [endDate, setEndDate] = useState(todayIsoDate);
  const [reason, setReason] = useState('');
  const [handover, setHandover] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const [hRes, cRes] = await Promise.allSettled([
        wardenApi.getMyLeaveHistory(),
        wardenApi.getLeaveCategories(),
      ]);
      if (hRes.status === 'fulfilled') setRows(asArray(hRes.value.data));
      if (cRes.status === 'fulfilled') {
        const cats = asArray(cRes.value.data);
        setCategories(cats);
        if (cats.length > 0) {
          setLeaveType(cats[0]?.name || cats[0]?.leaveType || 'Casual Leave');
        }
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleApply = async () => {
    if (!leaveType.trim() || !reason.trim()) {
      Alert.alert('Missing Fields', 'Leave type and reason are required.');
      return;
    }
    if (endDate < startDate) {
      Alert.alert('Invalid Dates', 'End date must be on or after start date.');
      return;
    }
    try {
      setBusy(true);
      await wardenApi.applyLeave({
        leaveType: leaveType.trim(),
        startDate,
        endDate,
        reason: reason.trim(),
        handover: handover.trim(),
      });
      setReason('');
      setHandover('');
      await loadData(false);
      Alert.alert('Submitted', 'Duty leave application sent for review.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to submit leave application.');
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
      <Card style={styles.card}>
        <Text style={styles.title}>Apply Staff Duty Leave</Text>
        {categories.length > 0 ? (
          <View style={styles.chipWrap}>
            {categories.map((c, idx) => {
              const label = c?.name || c?.leaveType || `Leave ${idx + 1}`;
              return (
                <TouchableOpacity
                  key={c.id ?? idx}
                  style={[styles.chip, leaveType === label && styles.chipActive]}
                  onPress={() => setLeaveType(label)}
                >
                  <Text style={[styles.chipText, leaveType === label && styles.chipTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <Input label="Leave Type" value={leaveType} onChangeText={setLeaveType} />
        )}

        <Input label="Start Date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} />
        <Input label="End Date (YYYY-MM-DD)" value={endDate} onChangeText={setEndDate} />
        <Input
          label="Reason"
          placeholder="Personal / Medical / Family urgency"
          value={reason}
          onChangeText={setReason}
        />
        <Input
          label="Hostel Duty Handover Notes (Optional)"
          placeholder="Alternate warden covering block night check"
          value={handover}
          onChangeText={setHandover}
        />
        <Button
          title={busy ? 'Submitting...' : 'Submit Application'}
          onPress={handleApply}
          disabled={busy}
        />
      </Card>

      <Text style={styles.sectionTitle}>My Leave Applications ({rows.length})</Text>
      {rows.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No leave applications submitted.</Text>
        </Card>
      ) : (
        rows.map((row, idx) => (
          <Card key={row.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(row, 'leaveType', 'type')}</Text>
                <Text style={styles.subText}>
                  {formatDateShort(row.startDate || row.fromDate)} →{' '}
                  {formatDateShort(row.endDate || row.toDate)}
                </Text>
                <Text style={styles.subText}>{readVal(row, 'reason')}</Text>
              </View>
              <Badge
                label={readVal(row, 'status')}
                variant={statusBadgeVariant(row.status)}
              />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  card: { padding: 14, gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  sectionTitle: { ...typography.title, fontSize: 15, color: colors.text, marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
