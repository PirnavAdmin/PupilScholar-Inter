import React, { useCallback, useMemo, useState } from 'react';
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
import wardenApi, { asArray } from '../services/wardenApi';
import {
  formatDateShort,
  readVal,
  statusBadgeVariant,
  todayIsoDate,
} from '../utils/wardenHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

export default function WardenOutpassScreen() {
  const [outpasses, setOutpasses] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [refreshing, setRefreshing] = useState(false);

  // Review Modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedAlloc, setSelectedAlloc] = useState(null);
  const [outpassType, setOutpassType] = useState('Day Outpass');
  const [fromDate, setFromDate] = useState(todayIsoDate);
  const [toDate, setToDate] = useState(todayIsoDate);
  const [reason, setReason] = useState('');
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const [oRes, aRes] = await Promise.allSettled([
        wardenApi.getOutpasses(),
        wardenApi.getStudentAllocations(),
      ]);
      if (oRes.status === 'fulfilled') setOutpasses(asArray(oRes.value.data));
      if (aRes.status === 'fulfilled') {
        setAllocations(
          asArray(aRes.value.data).filter((x) =>
            /active|allocated/i.test(String(x?.status || ''))
          )
        );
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

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return outpasses;
    return outpasses.filter(
      (o) => String(o?.status || 'Pending').toLowerCase() === statusFilter.toLowerCase()
    );
  }, [outpasses, statusFilter]);

  const matchedResidents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return allocations.slice(0, 6);
    return allocations
      .filter((a) =>
        `${a?.studentName || ''} ${a?.admissionNo || ''} ${a?.roomNumber || ''}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6);
  }, [allocations, studentQuery]);

  const handleDecision = async (decision) => {
    if (!reviewTarget) return;
    try {
      setSubmittingReview(true);
      await wardenApi.approveOutpass(reviewTarget.id, {
        status: decision,
        remarks: reviewRemarks.trim() || `${decision} by Hostel Warden`,
      });
      setReviewTarget(null);
      setReviewRemarks('');
      await loadData(false);
      Alert.alert('Updated', `Outpass request ${decision.toLowerCase()}.`);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to process decision.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCreateOutpass = async () => {
    if (!selectedAlloc || !reason.trim()) {
      Alert.alert('Missing Fields', 'Select a resident student and enter reason.');
      return;
    }
    try {
      setCreating(true);
      await wardenApi.createOutpass({
        studentId: selectedAlloc.studentId,
        allocationId: selectedAlloc.id,
        blockId: selectedAlloc.blockId,
        roomId: selectedAlloc.roomId,
        outpassType,
        fromDate,
        toDate,
        reason: reason.trim(),
        status: 'Approved',
      });
      setCreateOpen(false);
      setSelectedAlloc(null);
      setReason('');
      await loadData(false);
      Alert.alert('Created', 'Student outpass issued.');
    } catch (err) {
      Alert.alert('Creation Failed', err?.message || 'Unable to create outpass.');
    } finally {
      setCreating(false);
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
      <View style={styles.topRow}>
        <Button title="+ Issue Outpass" size="sm" onPress={() => setCreateOpen(true)} />
      </View>

      <View style={styles.chipWrap}>
        {['Pending', 'Approved', 'Rejected', 'ALL'].map((st) => (
          <TouchableOpacity
            key={st}
            style={[styles.chip, statusFilter === st && styles.chipActive]}
            onPress={() => setStatusFilter(st)}
          >
            <Text style={[styles.chipText, statusFilter === st && styles.chipTextActive]}>
              {st === 'ALL' ? `All (${outpasses.length})` : st}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No {statusFilter.toLowerCase()} outpass requests.</Text>
        </Card>
      ) : (
        filtered.map((req, idx) => {
          const isPending = String(req?.status || 'Pending').toLowerCase() === 'pending';
          return (
            <Card key={req.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(req, 'studentName', 'name')}</Text>
                  <Text style={styles.subText}>
                    {readVal(req, 'blockName')} • Rm {readVal(req, 'roomNumber')} •{' '}
                    {readVal(req, 'outpassType', 'leaveType', 'type')}
                  </Text>
                  <Text style={styles.subText}>
                    {formatDateShort(req.fromDate || req.departureDate)} →{' '}
                    {formatDateShort(req.toDate || req.expectedReturnDate)}
                  </Text>
                </View>
                <Badge
                  label={readVal(req, 'status')}
                  variant={statusBadgeVariant(req.status)}
                />
              </View>

              <Text style={styles.reasonText}>
                Reason: {readVal(req, 'reason', 'purpose')}
              </Text>
              {req.remarks ? (
                <Text style={styles.subText}>Warden Note: {req.remarks}</Text>
              ) : null}

              {isPending ? (
                <View style={styles.btnRow}>
                  <Button
                    title="Review Decision"
                    size="sm"
                    onPress={() => {
                      setReviewTarget(req);
                      setReviewRemarks('');
                    }}
                  />
                </View>
              ) : null}
            </Card>
          );
        })
      )}

      {/* Review Modal */}
      <Modal
        visible={Boolean(reviewTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Outpass Decision • {reviewTarget?.studentName}
            </Text>
            <Text style={styles.subText}>
              {reviewTarget?.outpassType || 'Gate Pass'}: {reviewTarget?.reason}
            </Text>
            <Input
              label="Warden Remarks"
              placeholder="Optional instructions or rejection reason"
              value={reviewRemarks}
              onChangeText={setReviewRemarks}
            />
            <View style={styles.btnRow}>
              <Button
                title="Reject"
                variant="danger"
                onPress={() => handleDecision('Rejected')}
                disabled={submittingReview}
                style={styles.flexOne}
              />
              <Button
                title="Approve"
                onPress={() => handleDecision('Approved')}
                disabled={submittingReview}
                style={styles.flexOne}
              />
            </View>
            <Button
              title="Close"
              variant="outline"
              onPress={() => setReviewTarget(null)}
            />
          </View>
        </View>
      </Modal>

      {/* Issue Outpass Modal */}
      <Modal
        visible={createOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
              <Text style={styles.modalTitle}>Issue Student Outpass</Text>
            <Input
              label="Search Resident"
              placeholder="Name, admission no, room..."
              value={studentQuery}
              onChangeText={setStudentQuery}
            />
            <View style={styles.chipWrap}>
              {matchedResidents.map((a, idx) => {
                const act = String(selectedAlloc?.id) === String(a.id);
                return (
                  <TouchableOpacity
                    key={a.id ?? idx}
                    style={[styles.chip, act && styles.chipActive]}
                    onPress={() => setSelectedAlloc(a)}
                  >
                    <Text style={[styles.chipText, act && styles.chipTextActive]}>
                      {a.studentName} ({a.roomNumber || '--'})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.chipWrap}>
              {['Day Outpass', 'Weekend Home', 'Emergency Leave'].map((tp) => (
                <TouchableOpacity
                  key={tp}
                  style={[styles.chip, outpassType === tp && styles.chipActive]}
                  onPress={() => setOutpassType(tp)}
                >
                  <Text style={[styles.chipText, outpassType === tp && styles.chipTextActive]}>
                    {tp}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input label="From Date (YYYY-MM-DD)" value={fromDate} onChangeText={setFromDate} />
            <Input label="Return Date (YYYY-MM-DD)" value={toDate} onChangeText={setToDate} />
            <Input
              label="Reason"
              placeholder="Home visit / Medical / Guardian request"
              value={reason}
              onChangeText={setReason}
            />

            <View style={styles.btnRow}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setCreateOpen(false)}
                style={styles.flexOne}
              />
              <Button
                title={creating ? 'Saving...' : 'Issue Outpass'}
                onPress={handleCreateOutpass}
                disabled={creating}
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

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  topRow: { flexDirection: 'row', justifyContent: 'flex-end' },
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
  card: { padding: 14, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  reasonText: { ...typography.body, fontSize: 13, color: colors.text },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textMuted },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    maxHeight: '85%',
    ...shadows.large,
  },
  modalScrollContent: {
    gap: spacing.sm,
  },
  modalTitle: { ...typography.title, color: colors.text },
});
