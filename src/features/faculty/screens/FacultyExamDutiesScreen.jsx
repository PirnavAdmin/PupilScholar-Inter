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
  TextInput,
  Share,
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
import SelectSheetModal from '../components/SelectSheetModal';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function dutyBadgeVariant(status) {
  switch (status) {
    case 'Today':
    case 'Pending Confirmation':
      return 'warning';
    case 'Upcoming':
      return 'info';
    case 'Completed':
    case 'Confirmed':
      return 'success';
    case 'Cancelled':
      return 'danger';
    default:
      return 'neutral';
  }
}

function normalizeDuty(d, idx) {
  return {
    ...d,
    id: d.dutyId ?? d.id ?? idx,
    examName: d.examinationName || d.examName || 'Examination Duty',
    examCode: d.examCode || d.examinationCode || d.code || '',
    examType: d.examCategory || d.examType || d.category || 'Regular',
    subject: d.subjectName || d.subject || 'Subject',
    date: d.date || d.examDate || '--',
    session: d.session || d.shift || '--',
    examHours: d.examHours || d.session || '--',
    venue: d.hallNumber || d.roomName || d.venue || d.hall || '--',
    reportingTime: d.reportingTime || '--',
    candidates: d.candidates || '--',
    role: d.role || 'Invigilator',
    status: d.status || 'Upcoming',
  };
}

export default function FacultyExamDutiesScreen() {
  const insets = useSafeAreaInsets();
  const { staffId } = useFaculty();
  const [duties, setDuties] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedDuty, setSelectedDuty] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Reassign state
  const [reassignDuty, setReassignDuty] = useState(null);
  const [staffOptions, setStaffOptions] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [reassignReason, setReassignReason] = useState('');
  const [staffPickerOpen, setStaffPickerOpen] = useState(false);
  const [reassigning, setReassigning] = useState(false);

  const loadDuties = useCallback(async () => {
    try {
      const res = await facultyApi.getExamDuties(staffId);
      const raw = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.items)
        ? res.data.items
        : [];
      setDuties(raw.map(normalizeDuty));
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load examination duties.');
    }
  }, [staffId]);

  useFocusEffect(
    useCallback(() => {
      loadDuties();
    }, [loadDuties])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDuties();
    setRefreshing(false);
  };

  const handleConfirm = async (duty) => {
    try {
      await facultyApi.confirmExamDuty(duty.id);
      await loadDuties();
      Alert.alert('Confirmed', `Invigilation slot for ${duty.examCode || duty.examName} confirmed.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const openReassignModal = async (duty) => {
    setReassignDuty(duty);
    setSelectedStaff(null);
    setReassignReason('');
    if (staffOptions.length === 0) {
      try {
        const res = await facultyApi.getStaffDropdown();
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.items)
          ? res.data.items
          : [];
        const opts = list
          .filter((s) => Number(s.staffId || s.id) !== Number(staffId))
          .map((s) => ({
            value: Number(s.staffId || s.id),
            label:
              s.fullName ||
              s.name ||
              `${s.firstName || ''} ${s.lastName || ''}`.trim() ||
              `Staff #${s.staffId || s.id}`,
            subtitle: [s.employeeId, s.department].filter(Boolean).join(' • '),
          }));
        setStaffOptions(opts);
      } catch (err) {
        Alert.alert('Warning', err?.message || 'Could not load replacement faculty list.');
      }
    }
  };

  const submitReassign = async () => {
    if (!reassignDuty || !selectedStaff) {
      Alert.alert('Validation', 'Please select a replacement faculty member.');
      return;
    }
    setReassigning(true);
    try {
      await facultyApi.reassignExamDuty(reassignDuty.id, {
        newStaffId: selectedStaff.value,
        reason: reassignReason.trim() || 'Requested reassignment via Faculty Mobile App',
      });
      setReassignDuty(null);
      await loadDuties();
      Alert.alert('Reassigned', `Duty reassigned to ${selectedStaff.label}.`);
    } catch (err) {
      Alert.alert('Reassign Failed', err?.message || 'Could not reassign exam duty.');
    } finally {
      setReassigning(false);
    }
  };

  const handleShareSlip = async (duty) => {
    try {
      await Share.share({
        title: `Invigilation Duty Slip - ${duty.examName}`,
        message: [
          'INVIGILATION DUTY SLIP',
          `Exam: ${duty.examName} (${duty.examCode})`,
          `Category: ${duty.examType}`,
          `Subject: ${duty.subject}`,
          `Date & Session: ${duty.date} • ${duty.session}`,
          `Reporting Time: ${duty.reportingTime}`,
          `Venue / Hall: ${duty.venue}`,
          `Role: ${duty.role || 'Invigilator'}`,
          `Status: ${duty.status}`,
        ].join('\n'),
      });
    } catch (err) {
      Alert.alert('Share Failed', err?.message || 'Could not open share sheet.');
    }
  };

  const handleExportRoster = async () => {
    try {
      const header = 'Exam Code,Exam Name,Category,Subject,Date,Session,Reporting Time,Venue,Role,Status';
      const rows = filtered.map(
        (d) =>
          `"${d.examCode || ''}","${d.examName}","${d.examType}","${d.subject}","${d.date}","${d.session}","${d.reportingTime}","${d.venue}","${d.role || 'Invigilator'}","${d.status}"`
      );
      await Share.share({
        title: 'Examination Duties Roster',
        message: [header, ...rows].join('\n'),
      });
    } catch (err) {
      Alert.alert('Export Failed', err?.message || 'Could not export roster.');
    }
  };

  const categories = useMemo(() => {
    const set = new Set(['All']);
    duties.forEach((d) => {
      if (d.examType) set.add(d.examType);
    });
    return Array.from(set);
  }, [duties]);

  const stats = useMemo(() => ({
    total: duties.length,
    upcoming: duties.filter((d) => d.status === 'Upcoming').length,
    today: duties.filter((d) => d.status === 'Today').length,
    completed: duties.filter((d) => d.status === 'Completed').length,
  }), [duties]);

  const filtered = useMemo(() => {
    return duties.filter((d) => {
      if (activeFilter !== 'All' && d.status !== activeFilter) return false;
      if (categoryFilter !== 'All' && d.examType !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${d.examName} ${d.examCode} ${d.subject} ${d.venue} ${d.examType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [duties, activeFilter, categoryFilter, search]);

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
          <KpiStatCard title="Total Duties" value={stats.total} icon="calendar-outline" icon3d="create-exam" color={colors.primary} onPress={() => setActiveFilter('All')} />
          <KpiStatCard title="Today" value={stats.today} icon="alert-circle-outline" icon3d="timetable" color={colors.warning} onPress={() => setActiveFilter('Today')} />
          <KpiStatCard title="Upcoming" value={stats.upcoming} icon="time-outline" icon3d="total-sections" color={colors.secondary} onPress={() => setActiveFilter('Upcoming')} />
          <KpiStatCard title="Completed" value={stats.completed} icon="checkmark-circle-outline" icon3d="results" color={colors.success} onPress={() => setActiveFilter('Completed')} />
        </View>

        {/* Unified Search & Filters Card */}
        <Card padding={spacing.md} style={{ marginBottom: spacing.md }}>
          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search exam, subject, hall..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
            />
          </View>

          <View style={styles.filterRow}>
            {['All', 'Today', 'Upcoming', 'Completed', 'Cancelled'].map((tab) => {
              const active = activeFilter === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setActiveFilter(tab)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{tab}</Text>
                </TouchableOpacity>
              );
            })}
            {(search.trim() || activeFilter !== 'All' || categoryFilter !== 'All') ? (
              <TouchableOpacity
                style={[styles.chip, { borderColor: colors.danger, backgroundColor: colors.dangerLight }]}
                onPress={() => {
                  setSearch('');
                  setActiveFilter('All');
                  setCategoryFilter('All');
                }}
              >
                <Text style={[styles.chipText, { color: colors.danger }]}>Reset Filters</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {categories.length > 1 && (
            <View style={[styles.catRow, { marginBottom: 0 }]}>
              {categories.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catChip, active && styles.catChipActive]}
                    onPress={() => setCategoryFilter(cat)}
                  >
                    <Text style={[styles.catText, active && styles.catTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </Card>

        {/* Unified Examination Duties Card */}
        <Card padding={spacing.md}>
          <View style={styles.sectionHeadRow}>
            <Text style={[styles.sectionTitle, { flex: 1, marginBottom: 0 }]}>
              Examination Duties &amp; Invigilation ({filtered.length})
            </Text>
            {filtered.length > 0 ? (
              <Button
                title="Export Roster"
                variant="outline"
                size="sm"
                onPress={handleExportRoster}
              />
            ) : null}
          </View>
          {filtered.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
              <Ionicons name="ribbon-outline" size={32} color={colors.textMuted} />
              <Text style={[styles.examName, { marginTop: spacing.xs }]}>No Exam Duties Found</Text>
            </View>
          ) : (
            filtered.map((d, idx) => {
              const isLast = idx === filtered.length - 1;
              return (
                <TouchableOpacity
                  key={d.id}
                  style={[styles.dutyRow, !isLast && styles.dutyDivider]}
                  activeOpacity={0.78}
                  onPress={() => setSelectedDuty(d)}
                >
                  <View style={styles.cardHead}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.examCode}>{d.examCode || '--'} • {d.examType}</Text>
                      <Text style={styles.examName}>{d.examName}</Text>
                    </View>
                    <Badge text={d.status} variant={dutyBadgeVariant(d.status)} />
                  </View>
                  <Text style={styles.subjectText}>{d.subject}</Text>
                  <View style={styles.metaList}>
                    <Text style={styles.metaItem}>Date: {d.date} • {d.session}</Text>
                    <Text style={styles.metaItem}>Reporting: {d.reportingTime}</Text>
                    <Text style={styles.metaItem}>Venue: {d.venue} ({d.role || 'Invigilator'})</Text>
                  </View>
                  <View style={styles.cardActions}>
                    <Button title="Details" variant="outline" size="sm" style={styles.dutyActionBtn} onPress={() => setSelectedDuty(d)} />
                    <Button title="Duty Slip" variant="outline" size="sm" style={styles.dutyActionBtn} onPress={() => handleShareSlip(d)} />
                    {d.status === 'Pending Confirmation' && (
                      <Button title="Confirm" variant="success" size="sm" style={styles.dutyActionBtn} onPress={() => handleConfirm(d)} />
                    )}
                    {d.status !== 'Completed' && d.status !== 'Cancelled' && (
                      <Button title="Reassign" variant="secondary" size="sm" style={styles.dutyActionBtn} onPress={() => openReassignModal(d)} />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </Card>
      </ScrollView>

      {/* Duty Detail Modal */}
      <Modal visible={Boolean(selectedDuty)} transparent animationType="slide" onRequestClose={() => setSelectedDuty(null)}>
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{selectedDuty?.examName}</Text>
                <Text style={styles.examCode}>{selectedDuty?.examCode} • {selectedDuty?.subject}</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedDuty(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <InfoRow label="Date & Session" value={`${selectedDuty?.date} (${selectedDuty?.session})`} />
              <InfoRow label="Exam Hours" value={selectedDuty?.examHours} />
              <InfoRow label="Reporting Time" value={selectedDuty?.reportingTime} />
              <InfoRow label="Hall / Venue" value={selectedDuty?.venue} />
              <InfoRow label="Candidates" value={selectedDuty?.candidates} />
              <InfoRow label="Role" value={selectedDuty?.role || 'Invigilator'} />

              <Text style={styles.sopTitle}>Standard Operating Procedures (SOPs)</Text>
              {(selectedDuty?.sops || []).map((sop, i) => (
                <Text key={i} style={styles.sopItem}>
                  {i + 1}. {sop}
                </Text>
              ))}
              <Button
                title="Share Official Duty Slip"
                variant="outline"
                style={{ marginTop: spacing.md }}
                onPress={() => selectedDuty && handleShareSlip(selectedDuty)}
              />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      {/* Reassign Duty Modal */}
      <Modal visible={Boolean(reassignDuty)} transparent animationType="slide" onRequestClose={() => setReassignDuty(null)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Reassign Duty</Text>
                <Text style={styles.examCode}>{reassignDuty?.examName} • {reassignDuty?.date}</Text>
              </View>
              <TouchableOpacity onPress={() => setReassignDuty(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              <TouchableOpacity style={styles.selectBox} onPress={() => setStaffPickerOpen(true)}>
                <Text style={styles.selectLabel}>Replacement Faculty</Text>
                <View style={styles.selectInner}>
                  <Text style={styles.selectVal}>
                    {selectedStaff?.label || 'Tap to choose staff member'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={colors.primary} />
                </View>
              </TouchableOpacity>
              <Input
                label="Reason for Reassignment"
                value={reassignReason}
                onChangeText={setReassignReason}
                placeholder="e.g. Scheduling conflict / Academic emergency"
              />
              <Button
                title="Confirm Reassignment"
                variant="primary"
                loading={reassigning}
                onPress={submitReassign}
              />
            </ScrollView>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>

      <SelectSheetModal
        visible={staffPickerOpen}
        title="Select Replacement Staff"
        options={staffOptions}
        selectedValue={selectedStaff?.value}
        onSelect={setSelectedStaff}
        onClose={() => setStaffPickerOpen(false)}
      />
    </View>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoVal}>{value || '--'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: spacing.sm },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 44,
    gap: 8,
    marginBottom: spacing.sm,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.text },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.xs },
  chip: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  catChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catChipActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  catText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  catTextActive: { color: colors.white },
  sectionHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  sectionTitle: { ...typography.title, fontSize: 16, marginBottom: spacing.xs },
  dutyRow: { paddingVertical: spacing.sm + 4 },
  dutyDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  examCode: { fontSize: 11, fontWeight: '700', color: colors.secondary },
  examName: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 2 },
  subjectText: { fontSize: 14, fontWeight: '600', color: colors.primary, marginTop: spacing.xs },
  metaList: { marginTop: spacing.xs + 2, gap: 3 },
  metaItem: { fontSize: 12, color: colors.textSecondary },
  cardActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.xs, marginTop: spacing.md },
  dutyActionBtn: { width: '48.5%' },
  selectBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    marginBottom: spacing.md,
  },
  selectLabel: { ...typography.caption, color: colors.textSecondary, marginBottom: 2 },
  selectInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  selectVal: { ...typography.body, fontWeight: '600', color: colors.text, flex: 1 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '82%' },
  modalHead: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { ...typography.title, fontSize: 17 },
  modalBody: { padding: spacing.md, paddingBottom: spacing.xl },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  infoLabel: { fontSize: 13, color: colors.textSecondary },
  infoVal: { fontSize: 13, fontWeight: '700', color: colors.text, maxWidth: '60%', textAlign: 'right' },
  sopTitle: { ...typography.title, fontSize: 15, marginTop: spacing.md, marginBottom: spacing.xs },
  sopItem: { fontSize: 13, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.xs },
});
