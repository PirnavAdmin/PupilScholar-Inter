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
import KpiStatCard from '../components/KpiStatCard';
import Cms3DIcon from '../components/Cms3DIcon';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function leaveVariant(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'approved') return 'success';
  if (s === 'rejected' || s === 'cancelled') return 'danger';
  return 'warning';
}

function formatShortDate(raw) {
  if (!raw) return '--';
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return String(raw).slice(0, 10);
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function FacultyLeaveScreen() {
  const insets = useSafeAreaInsets();
  const { staffId, selectedAcademicYear } = useFaculty();
  const [categories, setCategories] = useState([]);
  const [leaveSummary, setLeaveSummary] = useState(null);
  const [balance, setBalance] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCatId, setSelectedCatId] = useState(null);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadLeaveData = useCallback(async () => {
    try {
      const [catRes, sumRes, histRes, holRes] = await Promise.allSettled([
        facultyApi.getLeaveCategories(),
        facultyApi.getLeaveCategorySummary(),
        facultyApi.getMyLeaveHistory(),
        facultyApi.getHolidays(),
      ]);
      const catList =
        catRes.status === 'fulfilled' && Array.isArray(catRes.value?.data)
          ? catRes.value.data
          : [];
      setCategories(catList);
      if (catList.length > 0) {
        setSelectedCatId((prev) => prev || catList[0].leaveCategoryId);
      }
      if (sumRes.status === 'fulfilled' && sumRes.value?.data) {
        setLeaveSummary(sumRes.value.data);
      }
      const histData = histRes.status === 'fulfilled' ? histRes.value?.data : null;
      setLeaves(Array.isArray(histData?.history) ? histData.history : []);
      if (histData?.balance) setBalance(histData.balance);
      setHolidays(
        holRes.status === 'fulfilled' && Array.isArray(holRes.value?.data)
          ? holRes.value.data
          : []
      );
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load leave data.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLeaveData();
    }, [loadLeaveData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLeaveData();
    setRefreshing(false);
  };

  const getCategoryBalance = useCallback(
    (keyword, fallbackQuota) => {
      const cat = categories.find((c) => String(c.categoryName || '').toLowerCase().includes(keyword));
      const quota = Number(cat?.annualQuota || fallbackQuota);
      const used = leaves
        .filter(
          (l) =>
            String(l.status || '').toLowerCase() === 'approved' &&
            (`${l.leaveType} ${l.leaveCategoryName}`.toLowerCase().includes(keyword))
        )
        .reduce((sum, l) => sum + Number(l.totalDays || 0), 0);
      return `${Math.max(0, quota - used)} / ${quota}`;
    },
    [categories, leaves]
  );

  const effectiveDays = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) return 0;
    if (toDate < fromDate) return 0;
    let count = 0;
    const cur = new Date(`${fromDate}T00:00:00`);
    const end = new Date(`${toDate}T00:00:00`);
    while (cur <= end) {
      const iso = cur.toISOString().split('T')[0];
      const isHoliday = holidays.some((h) => iso >= (h.startDate || '').slice(0, 10) && iso <= (h.endDate || h.startDate || '').slice(0, 10));
      if (cur.getDay() !== 0 && !isHoliday) count++;
      cur.setDate(cur.getDate() + 1);
    }
    return count;
  }, [fromDate, toDate, holidays]);

  const handleApply = async () => {
    if (!fromDate.trim() || !toDate.trim() || !reason.trim()) {
      Alert.alert('Validation', 'Please enter From Date (YYYY-MM-DD), To Date, and Reason.');
      return;
    }
    if (selectedCatId === 'OTHER' && !customCategoryName.trim()) {
      Alert.alert('Validation', 'Please enter a custom leave category name.');
      return;
    }
    if (effectiveDays <= 0) {
      Alert.alert('Validation', 'Selected date range has 0 working days (Sundays & holidays excluded).');
      return;
    }
    setSubmitting(true);
    try {
      let resolvedCatId = selectedCatId;
      let resolvedCatName =
        categories.find((c) => c.leaveCategoryId === selectedCatId)?.categoryName ||
        'Casual Leave';

      if (selectedCatId === 'OTHER') {
        resolvedCatName = customCategoryName.trim();
        const code = resolvedCatName
          .split(/\s+/)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('')
          .slice(0, 4) || 'OTH';
        const created = await facultyApi
          .createLeaveCategory({
            categoryName: resolvedCatName,
            categoryCode: code,
            annualQuota: 5,
          })
          .catch(() => null);
        resolvedCatId = created?.data?.leaveCategoryId || created?.data?.id || null;
      }

      await facultyApi.applyLeave({
        staffId,
        leaveCategoryId: resolvedCatId || 1,
        leaveCategoryName: resolvedCatName,
        leaveType: resolvedCatName.split(' ')[0] || 'Casual',
        startDate: fromDate.trim(),
        endDate: toDate.trim(),
        totalDays: effectiveDays,
        reason: reason.trim(),
        academicYearId: selectedAcademicYear?.academicYearId || selectedAcademicYear?.id,
      });
      setModalOpen(false);
      setCustomCategoryName('');
      setFromDate('');
      setToDate('');
      setReason('');
      await loadLeaveData();
      Alert.alert('Submitted', 'Leave application submitted successfully.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const kpiCards = useMemo(() => {
    const badges = Array.isArray(leaveSummary?.badges) ? leaveSummary.badges : [];
    const palette = [colors.success, colors.secondary, colors.warning, colors.primary, '#7C3AED', '#0EA5E9'];
    const cards = [];

    if (balance) {
      cards.push({
        key: 'annual-balance',
        title: 'Annual Balance',
        value: `${balance.remaining ?? '--'} / ${balance.total ?? '--'}`,
        subtitle: `Used: ${balance.used ?? 0} days`,
        icon: 'pie-chart-outline',
        icon3d: 'staff-leave',
        color: colors.primary,
        fullWidth: true,
      });
    }

    if (badges.length > 0) {
      badges.forEach((b, idx) => {
        const kw = String(b.label || b.code || '').toLowerCase();
        const used = leaves
          .filter(
            (l) =>
              String(l.status || '').toLowerCase() === 'approved' &&
              `${l.leaveType || ''} ${l.leaveCategoryName || ''}`.toLowerCase().includes(kw)
          )
          .reduce((sum, l) => sum + Number(l.totalDays || 0), 0);
        const quota = Number(b.days || 0);
        cards.push({
          key: b.code || `badge-${idx}`,
          title: `${b.label || b.code} (${b.code || ''})`,
          value: `${Math.max(0, quota - used)} / ${quota}`,
          subtitle: 'Days Left',
          icon: 'calendar-outline',
          icon3d: 'staff-leave',
          color: palette[idx % palette.length],
        });
      });
    } else {
      categories.slice(0, 6).forEach((c, idx) => {
        const kw = String(c.categoryName || c.categoryCode || '').toLowerCase();
        const quota = Number(c.annualQuota || 0);
        const used = leaves
          .filter(
            (l) =>
              String(l.status || '').toLowerCase() === 'approved' &&
              `${l.leaveType || ''} ${l.leaveCategoryName || ''}`.toLowerCase().includes(kw)
          )
          .reduce((sum, l) => sum + Number(l.totalDays || 0), 0);
        cards.push({
          key: String(c.leaveCategoryId || idx),
          title: `${c.categoryName} (${c.categoryCode || ''})`,
          value: quota > 0 ? `${Math.max(0, quota - used)} / ${quota}` : 'Live',
          subtitle: 'Days Left',
          icon: 'calendar-outline',
          icon3d: 'staff-leave',
          color: palette[idx % palette.length],
        });
      });
    }
    return cards;
  }, [leaveSummary, balance, categories, leaves]);

  const handleCancel = (leave) => {
    const id = leave.staffLeaveRequestId || leave.id;
    Alert.alert('Cancel Leave', 'Are you sure you want to cancel this leave request?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          try {
            await facultyApi.cancelLeave(id);
            await loadLeaveData();
          } catch (err) {
            Alert.alert('Error', err.message);
          }
        },
      },
    ]);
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
        <View style={styles.kpiGrid}>
          {kpiCards.map((c) => (
            <KpiStatCard
              key={c.key}
              title={c.title}
              value={c.value}
              subtitle={c.subtitle}
              icon={c.icon}
              icon3d={c.icon3d}
              color={c.color}
              fullWidth={Boolean(c.fullWidth)}
            />
          ))}
        </View>

        <Button
          title="+ Apply for Leave"
          variant="primary"
          style={{ marginBottom: spacing.md }}
          onPress={() => setModalOpen(true)}
        />

        {/* Unified Leave Applications History Card */}
        <Card padding={spacing.md}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.sm }}>
            <Cms3DIcon name="staff-leave" size={20} />
            <Text style={styles.sectionTitle}>
              Leave Applications History ({leaves.length})
            </Text>
          </View>
          {leaves.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: spacing.lg, gap: 6 }}>
              <Ionicons name="calendar-outline" size={30} color={colors.textMuted} />
              <Text style={styles.leaveDates}>No Leave Applications Found</Text>
            </View>
          ) : (
            leaves.map((l, idx) => {
              const isLast = idx === leaves.length - 1;
              return (
                <View
                  key={l.staffLeaveRequestId || l.id || idx}
                  style={[styles.leaveRow, !isLast && styles.leaveDivider]}
                >
                  <View style={styles.leaveTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.leaveType}>{l.leaveCategoryName || l.leaveType}</Text>
                      <Text style={styles.leaveDates}>
                        {formatShortDate(l.startDate)} → {formatShortDate(l.endDate)} ({l.totalDays}d)
                      </Text>
                    </View>
                    <Badge text={l.status} variant={leaveVariant(l.status)} />
                  </View>
                  <Text style={styles.leaveReason}>{l.reason}</Text>
                  {l.createdAt ? (
                    <Text style={styles.leaveMeta}>Applied on: {formatShortDate(l.createdAt)}</Text>
                  ) : null}
                  {(l.approvedByUserName || l.approverName) ? (
                    <Text style={styles.leaveMeta}>Approver: {l.approvedByUserName || l.approverName}</Text>
                  ) : null}
                  {l.rejectionReason ? (
                    <Text style={[styles.leaveMeta, { color: colors.danger }]}>
                      Note: {l.rejectionReason}
                    </Text>
                  ) : null}
                  {l.status === 'Pending' && (
                    <Button
                      title="Cancel Application"
                      variant="danger"
                      size="sm"
                      style={{ marginTop: spacing.sm }}
                      onPress={() => handleCancel(l)}
                    />
                  )}
                </View>
              );
            })
          )}
        </Card>
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Apply for Staff Leave</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLbl}>Leave Category</Text>
              <View style={styles.catGrid}>
                {categories.map((c) => {
                  const active = selectedCatId === c.leaveCategoryId;
                  return (
                    <TouchableOpacity
                      key={c.leaveCategoryId}
                      style={[styles.catChip, active && styles.catChipActive]}
                      onPress={() => setSelectedCatId(c.leaveCategoryId)}
                    >
                      <Text style={[styles.catText, active && styles.catTextActive]}>
                        {c.categoryName} ({c.categoryCode})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                <TouchableOpacity
                  style={[styles.catChip, selectedCatId === 'OTHER' && styles.catChipActive]}
                  onPress={() => setSelectedCatId('OTHER')}
                >
                  <Text style={[styles.catText, selectedCatId === 'OTHER' && styles.catTextActive]}>
                    Others (Custom)
                  </Text>
                </TouchableOpacity>
              </View>

              {selectedCatId === 'OTHER' && (
                <Input
                  label="Custom Leave Category Name"
                  placeholder="e.g. Research Duty Leave"
                  value={customCategoryName}
                  onChangeText={setCustomCategoryName}
                />
              )}

              <Input label="From Date (YYYY-MM-DD)" placeholder="2026-12-10" value={fromDate} onChangeText={setFromDate} icon="calendar-outline" />
              <Input label="To Date (YYYY-MM-DD)" placeholder="2026-12-11" value={toDate} onChangeText={setToDate} icon="calendar-outline" />

              {effectiveDays > 0 && (
                <Badge text={`Effective Duration: ${effectiveDays} working day(s)`} variant="info" style={{ marginVertical: spacing.xs }} />
              )}

              <Input label="Reason" placeholder="Enter reason for leave..." value={reason} onChangeText={setReason} icon="document-text-outline" />

              <Button title="Submit Leave Request" variant="success" loading={submitting} style={{ marginTop: spacing.sm }} onPress={handleApply} />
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
  sectionTitle: { ...typography.title, fontSize: 16, marginBottom: spacing.xs },
  leaveRow: { paddingVertical: spacing.sm + 2 },
  leaveDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  leaveTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  leaveType: { fontSize: 15, fontWeight: '700', color: colors.text },
  leaveDates: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  leaveReason: { fontSize: 13, color: colors.text, marginTop: spacing.xs + 2 },
  leaveMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '85%' },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { ...typography.title, fontSize: 17 },
  modalBody: { padding: spacing.md, paddingBottom: spacing.xl },
  fieldLbl: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.sm },
  catChip: { paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.xs + 2, borderRadius: borderRadius.sm, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  catChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catText: { fontSize: 12, fontWeight: '600', color: colors.text },
  catTextActive: { color: colors.white },
});
