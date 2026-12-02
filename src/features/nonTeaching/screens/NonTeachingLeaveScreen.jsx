import React, { useState, useCallback, useMemo } from 'react';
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
import { nonTeachingApi } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import OptionSheetModal from '../components/OptionSheetModal';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const STATUS_FILTERS = ['All', 'Pending', 'Approved', 'Rejected', 'Cancelled'];

function statusVariant(st) {
  if (st === 'Approved') return 'success';
  if (st === 'Pending') return 'warning';
  if (st === 'Rejected') return 'danger';
  return 'neutral';
}

export default function NonTeachingLeaveScreen() {
  const [balances, setBalances] = useState([]);
  const [history, setHistory] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Apply modal
  const [applyOpen, setApplyOpen] = useState(false);
  const [catSheetOpen, setCatSheetOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    leaveCategoryId: 1,
    leaveCategoryName: 'Casual Leave (CL)',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    reason: '',
  });

  const loadLeave = useCallback(async () => {
    try {
      const [catRes, histRes] = await Promise.all([
        nonTeachingApi.getLeaveCategories(),
        nonTeachingApi.getLeaveHistory(),
      ]);
      const cats = Array.isArray(catRes?.data) ? catRes.data : [];
      const hData = histRes?.data || {};
      const balList = Array.isArray(hData.balances) && hData.balances.length > 0 ? hData.balances : cats;
      setBalances(balList);
      setHistory(Array.isArray(hData.history) ? hData.history : []);
      if (cats.length > 0 && !form.leaveCategoryName) {
        setForm((p) => ({
          ...p,
          leaveCategoryId: cats[0].leaveCategoryId || 1,
          leaveCategoryName: `${cats[0].categoryName} (${cats[0].categoryCode})`,
        }));
      }
    } catch (err) {
      console.warn('Leave load error:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLeave();
    }, [loadLeave])
  );

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return history;
    return history.filter((h) => h.status === statusFilter);
  }, [history, statusFilter]);

  const handleApplyLeave = async () => {
    if (!form.startDate.trim() || !form.endDate.trim() || !form.reason.trim()) {
      Alert.alert('Missing Details', 'Please specify From Date, To Date, and Reason.');
      return;
    }
    const start = new Date(`${form.startDate}T00:00:00`);
    const end = new Date(`${form.endDate}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      Alert.alert('Invalid Dates', 'Enter valid YYYY-MM-DD dates where To Date is on or after From Date.');
      return;
    }
    const totalDays = Math.max(1, Math.round((end - start) / 86400000) + 1);
    setSubmitting(true);
    try {
      await nonTeachingApi.applyLeave({
        ...form,
        leaveType: form.leaveCategoryName,
        totalDays,
      });
      setApplyOpen(false);
      setForm((p) => ({ ...p, reason: '' }));
      await loadLeave();
      Alert.alert('Leave Submitted', 'Your leave request is pending Administrative Officer approval.');
    } catch (err) {
      Alert.alert('Apply Failed', err?.message || 'Unable to submit leave request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLeave = (item) => {
    Alert.alert('Cancel Request', `Cancel leave request for ${item.startDate}?`, [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          try {
            await nonTeachingApi.cancelLeave(item.staffLeaveRequestId);
            await loadLeave();
          } catch (err) {
            Alert.alert('Error', err?.message || 'Could not cancel request.');
          }
        },
      },
    ]);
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
              loadLeave();
            }}
          />
        }
      >
        {/* Balances Card */}
        <Card style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>Leave Quotas</Text>
            <Button title="+ Apply Leave" size="sm" onPress={() => setApplyOpen(true)} />
          </View>
          {balances.map((b, idx) => {
            const avail = Number(b.remaining ?? b.annualQuota ?? 0);
            const total = Number(b.annualQuota || 12);
            const pct = total > 0 ? Math.min(100, Math.round((avail / total) * 100)) : 0;
            return (
              <View key={b.leaveCategoryId || b.categoryCode || idx} style={styles.quotaRow}>
                <View style={styles.quotaLabels}>
                  <Text style={styles.quotaName}>{b.categoryName} ({b.categoryCode})</Text>
                  <Text style={styles.quotaNums}>{avail} / {total} Days Left</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${pct}%` }]} />
                </View>
              </View>
            );
          })}
        </Card>

        {/* Status Chips */}
        <View style={styles.chipWrap}>
          {STATUS_FILTERS.map((st) => {
            const active = statusFilter === st;
            return (
              <TouchableOpacity
                key={st}
                onPress={() => setStatusFilter(st)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{st}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Leave Requests ({filtered.length})</Text>

        {loading ? (
          <Card>
            <Text style={styles.emptyText}>Loading leave requests...</Text>
          </Card>
        ) : filtered.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No leave requests match this status.</Text>
          </Card>
        ) : (
          filtered.map((item) => (
            <Card key={item.staffLeaveRequestId} style={styles.reqCard}>
              <View style={styles.reqTop}>
                <Text style={styles.reqType}>{item.leaveCategoryName || item.type}</Text>
                <Badge text={item.status} variant={statusVariant(item.status)} />
              </View>
              <Text style={styles.reqDates}>
                {item.startDate} to {item.endDate} • {item.totalDays} Day(s)
              </Text>
              <Text style={styles.reqReason}>{item.reason}</Text>
              {item.status === 'Pending' ? (
                <Button
                  title="Cancel Request"
                  size="sm"
                  variant="outline"
                  onPress={() => handleCancelLeave(item)}
                  style={{ marginTop: spacing.sm }}
                />
              ) : null}
            </Card>
          ))
        )}
      </ScrollView>

      {/* Apply Leave Modal */}
      <Modal visible={applyOpen} transparent animationType="slide" onRequestClose={() => setApplyOpen(false)}>
        <View style={styles.backdrop}>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Apply for Leave</Text>
              <TouchableOpacity onPress={() => setApplyOpen(false)} style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.md }}>
              <TouchableOpacity style={styles.selectBox} onPress={() => setCatSheetOpen(true)}>
                <Text style={styles.selectLabel}>Leave Type</Text>
                <View style={styles.selectInner}>
                  <Text style={styles.selectVal}>{form.leaveCategoryName}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>

              <Input
                label="From Date (YYYY-MM-DD)"
                value={form.startDate}
                onChangeText={(v) => setForm((p) => ({ ...p, startDate: v }))}
              />
              <Input
                label="To Date (YYYY-MM-DD)"
                value={form.endDate}
                onChangeText={(v) => setForm((p) => ({ ...p, endDate: v }))}
              />
              <Input
                label="Reason *"
                placeholder="Reason for leave..."
                value={form.reason}
                onChangeText={(v) => setForm((p) => ({ ...p, reason: v }))}
                multiline
              />
              <Button title="Submit Leave Application" onPress={handleApplyLeave} loading={submitting} />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      <OptionSheetModal
        visible={catSheetOpen}
        title="Select Leave Category"
        options={balances.map((b) => ({
          label: `${b.categoryName} (${b.categoryCode})`,
          subtitle: `${b.remaining ?? b.annualQuota} days available`,
          value: b.leaveCategoryId || b.categoryCode,
        }))}
        selectedValue={form.leaveCategoryId}
        onSelect={(item) =>
          setForm((p) => ({
            ...p,
            leaveCategoryId: item.value,
            leaveCategoryName: item.label,
          }))
        }
        onClose={() => setCatSheetOpen(false)}
        searchable={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { marginBottom: spacing.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  sectionTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  quotaRow: { marginBottom: spacing.sm },
  quotaLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  quotaName: { ...typography.caption, fontWeight: '600', color: colors.text },
  quotaNums: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  track: { height: 7, borderRadius: borderRadius.full, backgroundColor: colors.surface, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary, borderRadius: borderRadius.full },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  chip: { paddingHorizontal: spacing.sm + 4, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  reqCard: { marginBottom: spacing.sm },
  reqTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  reqType: { ...typography.subtitle, fontSize: 15, color: colors.text },
  reqDates: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  reqReason: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '80%' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  sheetTitle: { ...typography.title, color: colors.text },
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
