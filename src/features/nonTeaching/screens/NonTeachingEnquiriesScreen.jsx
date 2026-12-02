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
import { useNonTeaching } from '../context/NonTeachingContext';
import { nonTeachingApi } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import MetricGridCard from '../components/MetricGridCard';
import OptionSheetModal from '../components/OptionSheetModal';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const STATUS_FILTERS = ['All', 'New', 'In Progress', 'Contacted', 'Resolved'];
const CONTACT_METHODS = [
  { label: 'Phone Call', value: 'Phone' },
  { label: 'WhatsApp', value: 'WhatsApp' },
  { label: 'Email', value: 'Email' },
  { label: 'Walk-In / In-Person', value: 'In-Person' },
];

function statusVariant(st) {
  if (st === 'Resolved') return 'success';
  if (st === 'Contacted') return 'info';
  if (st === 'In Progress') return 'warning';
  return 'danger';
}

export default function NonTeachingEnquiriesScreen() {
  const { profile, selectedCampus } = useNonTeaching();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ totalCount: 0, newCount: 0, inProgressCount: 0, contactedCount: 0, resolvedCount: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Follow-up modal
  const [activeEnq, setActiveEnq] = useState(null);
  const [modalStatus, setModalStatus] = useState('Contacted');
  const [modalMethod, setModalMethod] = useState('Phone');
  const [modalNotes, setModalNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [sheetCfg, setSheetCfg] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [listRes, statsRes] = await Promise.all([
        nonTeachingApi.getEnquiries({ campusId: selectedCampus?.id }),
        nonTeachingApi.getEnquiryStats(selectedCampus?.id),
      ]);
      const list = Array.isArray(listRes?.data) ? listRes.data : [];
      setItems(list);
      if (statsRes?.data) setStats(statsRes.data);
    } catch (err) {
      console.warn('Enquiries load error:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCampus?.id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((e) => {
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (q) {
        const hay = `${e.enquiryNo || ''} ${e.studentName || ''} ${e.parentName || ''} ${e.phone || ''} ${e.enquiryType || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, searchTerm]);

  const handleTakeCharge = async (enq) => {
    try {
      await nonTeachingApi.takeChargeEnquiry(
        enq.id,
        profile?.fullName || profile?.name || 'Receptionist',
        profile?.designation || 'Receptionist'
      );
      await loadData();
      Alert.alert('Assigned', `You are now handling enquiry ${enq.enquiryNo || enq.id}.`);
    } catch (err) {
      Alert.alert('Action Failed', err?.message || 'Unable to assign enquiry.');
    }
  };

  const openFollowUp = (enq) => {
    setActiveEnq(enq);
    setModalStatus(enq.status === 'New' ? 'Contacted' : enq.status);
    setModalMethod('Phone');
    setModalNotes(enq.followUpNotes || '');
  };

  const handleSaveFollowUp = async () => {
    if (!modalNotes.trim()) {
      Alert.alert('Notes Required', 'Please log summary follow-up notes.');
      return;
    }
    setSaving(true);
    try {
      await nonTeachingApi.updateEnquiryStatus(activeEnq.id, {
        status: modalStatus,
        contactMethod: modalMethod,
        notes: modalNotes.trim(),
        actorName: profile?.fullName || profile?.name || 'Staff',
      });
      setActiveEnq(null);
      await loadData();
      Alert.alert('Follow-Up Saved', 'Enquiry status updated.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to update enquiry.');
    } finally {
      setSaving(false);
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
              loadData();
            }}
          />
        }
      >
        {/* Stats KPI 2x2 */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCell}>
            <MetricGridCard title="Total" value={stats.totalCount ?? items.length} icon="call-outline" color={colors.primary} />
          </View>
          <View style={styles.kpiCell}>
            <MetricGridCard title="New" value={stats.newCount ?? 0} icon="sparkles-outline" color={colors.danger} />
          </View>
          <View style={styles.kpiCell}>
            <MetricGridCard title="Contacted" value={stats.contactedCount ?? 0} icon="chatbubbles-outline" color={colors.secondary} />
          </View>
          <View style={styles.kpiCell}>
            <MetricGridCard title="Resolved" value={stats.resolvedCount ?? 0} icon="checkmark-done-outline" color={colors.success} />
          </View>
        </View>

        <Card style={styles.filterCard}>
          <Input
            label="Search Enquiries"
            placeholder="Student, parent, phone, type..."
            value={searchTerm}
            onChangeText={setSearchTerm}
            icon="search-outline"
            style={{ marginBottom: spacing.sm }}
          />
          <View style={styles.chipWrap}>
            {STATUS_FILTERS.map((st) => {
              const active = statusFilter === st;
              return (
                <TouchableOpacity
                  key={st}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setStatusFilter(st)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{st}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        <Text style={styles.sectionTitle}>Front Desk Enquiries ({filtered.length})</Text>

        {loading ? (
          <Card>
            <Text style={styles.emptyText}>Loading enquiries...</Text>
          </Card>
        ) : filtered.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No enquiries match these filters.</Text>
          </Card>
        ) : (
          filtered.map((enq) => (
            <Card key={enq.id} style={styles.card}>
              <View style={styles.topRow}>
                <Text style={styles.enqNo}>{enq.enquiryNo || `ENQ-${enq.id}`}</Text>
                <Badge text={enq.status} variant={statusVariant(enq.status)} />
              </View>
              <Text style={styles.studentName}>{enq.studentName} ({enq.enquiryType})</Text>
              <Text style={styles.metaText}>
                Parent: {enq.parentName || '--'} • {enq.phone || '--'}
              </Text>
              {enq.message ? <Text style={styles.message}>{enq.message}</Text> : null}
              {enq.handledByStaffName ? (
                <Text style={styles.handlerText}>Handler: {enq.handledByStaffName}</Text>
              ) : null}
              <View style={styles.btnRow}>
                {!enq.handledByStaffName ? (
                  <Button
                    title="Take Charge"
                    size="sm"
                    variant="secondary"
                    onPress={() => handleTakeCharge(enq)}
                    style={{ flex: 1 }}
                  />
                ) : null}
                <Button
                  title="Update Follow-Up"
                  size="sm"
                  variant="outline"
                  onPress={() => openFollowUp(enq)}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      {/* Follow-Up Modal */}
      <Modal visible={Boolean(activeEnq)} transparent animationType="slide" onRequestClose={() => setActiveEnq(null)}>
        <View style={styles.backdrop}>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Update Enquiry Follow-Up</Text>
              <TouchableOpacity onPress={() => setActiveEnq(null)} style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.md }}>
              <TouchableOpacity
                style={styles.selectBox}
                onPress={() =>
                  setSheetCfg({
                    title: 'New Enquiry Status',
                    options: STATUS_FILTERS.filter((s) => s !== 'All').map((s) => ({ label: s, value: s })),
                    value: modalStatus,
                    onSelect: (o) => setModalStatus(o.value),
                  })
                }
              >
                <Text style={styles.selectLabel}>Status</Text>
                <View style={styles.selectInner}>
                  <Text style={styles.selectVal}>{modalStatus}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.selectBox}
                onPress={() =>
                  setSheetCfg({
                    title: 'Contact Method',
                    options: CONTACT_METHODS,
                    value: modalMethod,
                    onSelect: (o) => setModalMethod(o.value),
                  })
                }
              >
                <Text style={styles.selectLabel}>Contact Method</Text>
                <View style={styles.selectInner}>
                  <Text style={styles.selectVal}>{modalMethod}</Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
                </View>
              </TouchableOpacity>

              <Input
                label="Follow-Up Notes *"
                placeholder="Summary of call, campus tour, or fee discussion..."
                value={modalNotes}
                onChangeText={setModalNotes}
                multiline
              />
              <Button title="Save Follow-Up" onPress={handleSaveFollowUp} loading={saving} />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      {sheetCfg ? (
        <OptionSheetModal
          visible
          title={sheetCfg.title}
          options={sheetCfg.options}
          selectedValue={sheetCfg.value}
          onSelect={sheetCfg.onSelect}
          onClose={() => setSheetCfg(null)}
          searchable={false}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs, marginBottom: spacing.xs },
  kpiCell: { width: '50%', paddingHorizontal: spacing.xs, marginBottom: spacing.sm },
  filterCard: { marginBottom: spacing.md },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.sm + 4, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  sectionTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  card: { marginBottom: spacing.sm },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  enqNo: { ...typography.caption, fontWeight: '800', color: colors.primary },
  studentName: { ...typography.subtitle, fontSize: 15, color: colors.text, marginBottom: 2 },
  metaText: { ...typography.caption, color: colors.textSecondary, marginBottom: 6 },
  message: { ...typography.caption, color: colors.textSecondary, lineHeight: 18, marginBottom: 6 },
  handlerText: { ...typography.caption, fontWeight: '600', color: colors.secondary, marginBottom: 8 },
  btnRow: { flexDirection: 'row', gap: spacing.sm },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '85%' },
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
