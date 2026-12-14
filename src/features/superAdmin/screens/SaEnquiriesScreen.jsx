import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import superAdminMobileApi from '../services/superAdminMobileApi';
import {
  badgeVariantForStatus,
  formatDateTimeShort,
  readVal,
} from '../utils/superAdminHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

const STATUS_OPTIONS = ['All', 'New', 'In Progress', 'Contacted', 'Resolved'];

export default function SaEnquiriesScreen() {
  const [enquiries, setEnquiries] = useState([]);
  const [stats, setStats] = useState({});
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [updateTarget, setUpdateTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState('In Progress');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        const [listRes, stRes] = await Promise.allSettled([
          superAdminMobileApi.listEnquiries({
            status: statusFilter !== 'All' ? statusFilter : undefined,
            search: search.trim() || undefined,
            page: 1,
            pageSize: 50,
          }),
          superAdminMobileApi.getEnquiryStats(),
        ]);
        if (listRes.status === 'fulfilled') setEnquiries(listRes.value || []);
        if (stRes.status === 'fulfilled') setStats(stRes.value || {});
      } finally {
        setRefreshing(false);
      }
    },
    [statusFilter, search]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleTakeCharge = async (enq) => {
    const id = enq.enquiryId || enq.id;
    try {
      setBusy(true);
      await superAdminMobileApi.takeChargeEnquiry(id);
      await loadData(false);
      Alert.alert('Assigned', 'You have taken charge of this enquiry.');
    } catch (err) {
      Alert.alert('Action Failed', err?.message || 'Unable to claim enquiry.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveStatus = async () => {
    if (!updateTarget) return;
    const id = updateTarget.enquiryId || updateTarget.id;
    try {
      setBusy(true);
      await superAdminMobileApi.updateEnquiryStatus(id, {
        status: nextStatus,
        responseNotes: notes.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setUpdateTarget(null);
      setNotes('');
      await loadData(false);
      Alert.alert('Updated', `Enquiry marked as ${nextStatus}.`);
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Unable to update status.');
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
      <View style={styles.kpiGrid}>
        <StatTile label="Total Leads" value={stats.totalCount ?? enquiries.length} />
        <StatTile label="New" value={stats.newCount ?? 0} />
        <StatTile label="In Progress" value={stats.inProgressCount ?? 0} />
        <StatTile label="Resolved" value={stats.resolvedCount ?? 0} />
      </View>

      <Card style={styles.filterCard}>
        <Input
          icon="search-outline"
          placeholder="Search requester, college, phone..."
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.chipWrap}>
          {STATUS_OPTIONS.map((st) => (
            <TouchableOpacity
              key={st}
              style={[styles.chip, statusFilter === st && styles.chipActive]}
              onPress={() => setStatusFilter(st)}
            >
              <Text style={[styles.chipText, statusFilter === st && styles.chipTextActive]}>
                {st}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {enquiries.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No enquiries found for this filter.</Text>
        </Card>
      ) : (
        enquiries.map((e, idx) => (
          <Card key={e.enquiryId ?? e.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(e, 'name', 'fullName', 'studentName')}</Text>
                <Text style={styles.subText}>
                  {readVal(e, 'phone', 'mobile')} • {readVal(e, 'email')}
                </Text>
                <Text style={styles.subText}>
                  {readVal(e, 'enquiryType', 'category')} •{' '}
                  {formatDateTimeShort(e.createdAt)}
                </Text>
                {e.handledByStaffName ? (
                  <Text style={styles.handlerText}>Handler: {e.handledByStaffName}</Text>
                ) : null}
              </View>
              <Badge text={readVal(e, 'status')} variant={badgeVariantForStatus(e.status)} />
            </View>
            {e.message ? <Text style={styles.subText}>{e.message}</Text> : null}

            <View style={styles.btnRow}>
              <Button
                title="Take Charge"
                size="sm"
                variant="outline"
                disabled={busy}
                onPress={() => handleTakeCharge(e)}
                style={styles.flexOne}
              />
              <Button
                title="Update Status"
                size="sm"
                onPress={() => {
                  setUpdateTarget(e);
                  setNextStatus(e.status || 'In Progress');
                  setNotes(e.responseNotes || e.notes || '');
                }}
                style={styles.flexOne}
              />
            </View>
          </Card>
        ))
      )}

      <Modal
        visible={Boolean(updateTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setUpdateTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>
                Update Enquiry: {updateTarget?.name || updateTarget?.fullName}
              </Text>
              <View style={[styles.chipWrap, { marginVertical: 8 }]}>
                {STATUS_OPTIONS.filter((s) => s !== 'All').map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.chip, nextStatus === st && styles.chipActive]}
                    onPress={() => setNextStatus(st)}
                  >
                    <Text style={[styles.chipText, nextStatus === st && styles.chipTextActive]}>
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Input
                label="Follow-up Notes"
                placeholder="Called / sent proposal..."
                value={notes}
                onChangeText={setNotes}
                multiline
              />
              <View style={styles.btnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setUpdateTarget(null)}
                  style={styles.flexOne}
                />
                <Button
                  title={busy ? 'Saving...' : 'Save Status'}
                  disabled={busy}
                  onPress={handleSaveStatus}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

function StatTile({ label, value }) {
  return (
    <View style={styles.kpiCard}>
      <Text style={styles.kpiVal}>{value}</Text>
      <Text style={styles.subText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  flexOne: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    ...shadows.small,
  },
  kpiVal: { fontSize: 19, fontWeight: '800', color: colors.primary },
  filterCard: { padding: 14, gap: 10 },
  card: { padding: 14, gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  handlerText: { fontSize: 11.5, fontWeight: '700', color: colors.secondary, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textMuted },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    maxHeight: '85%',
    gap: 8,
    ...shadows.large,
  },
  modalTitle: { ...typography.title, color: colors.text },
});
