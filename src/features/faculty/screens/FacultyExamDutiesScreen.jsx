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
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import KpiStatCard from '../components/KpiStatCard';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function dutyBadgeVariant(status) {
  switch (status) {
    case 'Today':
      return 'warning';
    case 'Upcoming':
      return 'info';
    case 'Completed':
      return 'success';
    case 'Cancelled':
      return 'danger';
    default:
      return 'neutral';
  }
}

export default function FacultyExamDutiesScreen() {
  const { staffId } = useFaculty();
  const [duties, setDuties] = useState([]);
  const [activeFilter, setActiveFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedDuty, setSelectedDuty] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadDuties = useCallback(async () => {
    try {
      const res = await facultyApi.getExamDuties(staffId);
      setDuties(Array.isArray(res.data) ? res.data : []);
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
      Alert.alert('Confirmed', `Invigilation slot for ${duty.examCode} confirmed.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const stats = useMemo(() => ({
    total: duties.length,
    upcoming: duties.filter((d) => d.status === 'Upcoming').length,
    today: duties.filter((d) => d.status === 'Today').length,
    completed: duties.filter((d) => d.status === 'Completed').length,
  }), [duties]);

  const filtered = useMemo(() => {
    return duties.filter((d) => {
      if (activeFilter !== 'All' && d.status !== activeFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${d.examName} ${d.examCode} ${d.subject} ${d.venue}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [duties, activeFilter, search]);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.kpiGrid}>
          <KpiStatCard title="Total Duties" value={stats.total} icon="calendar-outline" color={colors.primary} onPress={() => setActiveFilter('All')} />
          <KpiStatCard title="Today" value={stats.today} icon="alert-circle-outline" color={colors.warning} onPress={() => setActiveFilter('Today')} />
          <KpiStatCard title="Upcoming" value={stats.upcoming} icon="time-outline" color={colors.secondary} onPress={() => setActiveFilter('Upcoming')} />
          <KpiStatCard title="Completed" value={stats.completed} icon="checkmark-circle-outline" color={colors.success} onPress={() => setActiveFilter('Completed')} />
        </View>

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
          {['All', 'Today', 'Upcoming', 'Completed'].map((tab) => {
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
        </View>

        {filtered.map((d) => (
          <Card key={d.id} style={styles.card} padding={spacing.md} onPress={() => setSelectedDuty(d)}>
            <View style={styles.cardHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.examCode}>{d.examCode} • {d.examType || 'Exam'}</Text>
                <Text style={styles.examName}>{d.examName}</Text>
              </View>
              <Badge text={d.status} variant={dutyBadgeVariant(d.status)} />
            </View>
            <Text style={styles.subjectText}>{d.subject}</Text>
            <View style={styles.metaList}>
              <Text style={styles.metaItem}>📅 {d.date} • {d.session}</Text>
              <Text style={styles.metaItem}>⏰ Reporting: {d.reportingTime}</Text>
              <Text style={styles.metaItem}>📍 {d.venue} ({d.role || 'Invigilator'})</Text>
            </View>
            <View style={styles.cardActions}>
              <Button title="SOPs & Details" variant="outline" size="sm" style={{ flex: 1 }} onPress={() => setSelectedDuty(d)} />
              {d.status === 'Pending Confirmation' && (
                <Button title="Confirm" variant="success" size="sm" style={{ flex: 1 }} onPress={() => handleConfirm(d)} />
              )}
            </View>
          </Card>
        ))}
      </ScrollView>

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
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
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
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 46,
    gap: 8,
    marginBottom: spacing.sm,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.text },
  filterRow: { flexDirection: 'row', gap: 6, marginBottom: spacing.md },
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
  chipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  card: { marginBottom: spacing.sm },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  examCode: { fontSize: 11, fontWeight: '700', color: colors.secondary },
  examName: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 2 },
  subjectText: { fontSize: 14, fontWeight: '600', color: colors.primary, marginTop: spacing.xs },
  metaList: { marginTop: spacing.xs + 2, gap: 3 },
  metaItem: { fontSize: 12, color: colors.textSecondary },
  cardActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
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
