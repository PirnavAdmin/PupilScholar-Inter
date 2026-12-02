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
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import KpiStatCard from '../components/KpiStatCard';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function leaveVariant(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'approved') return 'success';
  if (s === 'rejected' || s === 'cancelled') return 'danger';
  return 'warning';
}

export default function FacultyLeaveScreen() {
  const { staffId, selectedAcademicYear } = useFaculty();
  const [categories, setCategories] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCatId, setSelectedCatId] = useState(null);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadLeaveData = useCallback(async () => {
    try {
      const [catRes, histRes, holRes] = await Promise.all([
        facultyApi.getLeaveCategories(),
        facultyApi.getMyLeaveHistory(),
        facultyApi.getHolidays(),
      ]);
      const catList = Array.isArray(catRes.data) ? catRes.data : [];
      setCategories(catList);
      if (catList.length > 0 && !selectedCatId) {
        setSelectedCatId(catList[0].leaveCategoryId);
      }
      setLeaves(Array.isArray(histRes.data?.history) ? histRes.data.history : []);
      setHolidays(Array.isArray(holRes.data) ? holRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load leave data.');
    }
  }, [selectedCatId]);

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
    if (effectiveDays <= 0) {
      Alert.alert('Validation', 'Selected date range has 0 working days (Sundays & holidays excluded).');
      return;
    }
    const cat = categories.find((c) => c.leaveCategoryId === selectedCatId);
    setSubmitting(true);
    try {
      await facultyApi.applyLeave({
        staffId,
        leaveCategoryId: selectedCatId || 1,
        leaveCategoryName: cat?.categoryName || 'Casual Leave',
        leaveType: cat?.categoryName?.split(' ')[0] || 'Casual',
        startDate: fromDate.trim(),
        endDate: toDate.trim(),
        totalDays: effectiveDays,
        reason: reason.trim(),
        academicYearId: selectedAcademicYear?.id,
      });
      setModalOpen(false);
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
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.kpiGrid}>
          <KpiStatCard title="Casual (CL)" value={getCategoryBalance('casual', 12)} subtitle="Days Left" icon="calendar-outline" color={colors.success} />
          <KpiStatCard title="Sick (SL)" value={getCategoryBalance('sick', 10)} subtitle="Days Left" icon="medkit-outline" color={colors.secondary} />
          <KpiStatCard title="Earned (EL)" value={getCategoryBalance('earned', 15)} subtitle="Days Left" icon="star-outline" color={colors.warning} />
          <KpiStatCard title="On-Duty (OD)" value={getCategoryBalance('duty', 8)} subtitle="Days Left" icon="briefcase-outline" color="#7C3AED" />
        </View>

        <Button
          title="+ Apply for Leave"
          variant="primary"
          style={{ marginBottom: spacing.md }}
          onPress={() => setModalOpen(true)}
        />

        <Text style={styles.sectionTitle}>Leave History ({leaves.length})</Text>
        {leaves.map((l, idx) => (
          <Card key={l.staffLeaveRequestId || l.id || idx} style={styles.leaveCard} padding={spacing.md}>
            <View style={styles.leaveTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.leaveType}>{l.leaveCategoryName || l.leaveType}</Text>
                <Text style={styles.leaveDates}>
                  {String(l.startDate).slice(0, 10)} → {String(l.endDate).slice(0, 10)} ({l.totalDays}d)
                </Text>
              </View>
              <Badge text={l.status} variant={leaveVariant(l.status)} />
            </View>
            <Text style={styles.leaveReason}>{l.reason}</Text>
            {l.status === 'Pending' && (
              <Button
                title="Cancel Application"
                variant="danger"
                size="sm"
                style={{ marginTop: spacing.sm }}
                onPress={() => handleCancel(l)}
              />
            )}
          </Card>
        ))}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Apply for Leave</Text>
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
              </View>

              <Input label="From Date (YYYY-MM-DD)" placeholder="2026-12-10" value={fromDate} onChangeText={setFromDate} icon="calendar-outline" />
              <Input label="To Date (YYYY-MM-DD)" placeholder="2026-12-11" value={toDate} onChangeText={setToDate} icon="calendar-outline" />

              {effectiveDays > 0 && (
                <Badge text={`Effective Duration: ${effectiveDays} working day(s)`} variant="info" style={{ marginVertical: spacing.xs }} />
              )}

              <Input label="Reason" placeholder="Enter reason for leave..." value={reason} onChangeText={setReason} icon="document-text-outline" />

              <Button title="Submit Leave Request" variant="success" loading={submitting} style={{ marginTop: spacing.sm }} onPress={handleApply} />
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
  sectionTitle: { ...typography.title, fontSize: 16, marginBottom: spacing.xs },
  leaveCard: { marginBottom: spacing.xs + 2 },
  leaveTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  leaveType: { fontSize: 15, fontWeight: '700', color: colors.text },
  leaveDates: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  leaveReason: { fontSize: 13, color: colors.text, marginTop: spacing.xs + 2 },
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
