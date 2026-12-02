import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Switch,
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
import SelectSheetModal from '../components/SelectSheetModal';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const EXPENSE_CATEGORIES = [
  'Travel',
  'Accommodation',
  'Food',
  'Teaching Materials',
  'Office Supplies',
  'Equipment',
  'Other',
];

const PAYMENT_METHODS = ['Bank Transfer', 'UPI', 'Cash', 'Cheque', 'Other'];

function claimVariant(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'approved' || s === 'paid') return 'success';
  if (s === 'rejected') return 'danger';
  if (s === 'under review') return 'info';
  return 'warning';
}

export default function FacultyReimbursementScreen() {
  const { profile } = useFaculty();
  const [activeTab, setActiveTab] = useState('submit'); // 'submit' | 'my-claims'
  const [claims, setClaims] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Claim Form State
  const [category, setCategory] = useState('Teaching Materials');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');
  const [proofRef, setProofRef] = useState('');
  const [declaration, setDeclaration] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [pickerType, setPickerType] = useState(null); // 'category' | 'payment'
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [detailClaim, setDetailClaim] = useState(null);

  const loadClaims = useCallback(async () => {
    try {
      const res = await facultyApi.getMyClaims({ facultyId: profile?.employeeId });
      setClaims(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load reimbursement claims.');
    }
  }, [profile?.employeeId]);

  useFocusEffect(
    useCallback(() => {
      loadClaims();
    }, [loadClaims])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadClaims();
    setRefreshing(false);
  };

  const summary = useMemo(() => {
    const total = claims.length;
    const pending = claims.filter((c) => c.status === 'Pending' || c.status === 'Under Review').length;
    const approved = claims.filter((c) => c.status === 'Approved' || c.status === 'Paid').length;
    const rejected = claims.filter((c) => c.status === 'Rejected').length;
    return { total, pending, approved, rejected };
  }, [claims]);

  const handleSubmit = async () => {
    if (!expenseDate.trim() || !amount || Number(amount) <= 0) {
      Alert.alert('Validation', 'Please enter a valid expense date and amount > ₹0.');
      return;
    }
    if (purpose.trim().length < 5) {
      Alert.alert('Validation', 'Purpose must be at least 5 characters.');
      return;
    }
    if (!declaration) {
      Alert.alert('Validation', 'Please confirm the authenticity declaration.');
      return;
    }
    setSubmitting(true);
    try {
      await facultyApi.submitReimbursementClaim({
        facultyId: profile?.employeeId,
        facultyName: profile?.fullName,
        department: profile?.department,
        designation: profile?.designation,
        expenseCategory: category,
        expenseDate: expenseDate.trim(),
        amount: Number(amount),
        preferredPaymentMethod: paymentMethod,
        purpose: purpose.trim(),
        additionalNotes: notes.trim(),
        proof: { name: proofRef.trim() || 'Mobile_Receipt_Proof.jpg', type: 'image/jpeg' },
        declaration: true,
      });
      setAmount('');
      setPurpose('');
      setNotes('');
      setProofRef('');
      setDeclaration(false);
      await loadClaims();
      setActiveTab('my-claims');
      Alert.alert('Claim Submitted', 'Your reimbursement claim is now pending review.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredClaims = useMemo(() => {
    if (statusFilter === 'ALL') return claims;
    return claims.filter((c) => c.status === statusFilter);
  }, [claims, statusFilter]);

  return (
    <View style={styles.container}>
      <View style={styles.segmentWrap}>
        {[
          { key: 'submit', label: 'Submit Claim' },
          { key: 'my-claims', label: `My Claims (${claims.length})` },
        ].map((t) => {
          const active = activeTab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              onPress={() => setActiveTab(t.key)}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.kpiGrid}>
          <KpiStatCard title="Total Claims" value={summary.total} icon="receipt-outline" color={colors.primary} />
          <KpiStatCard title="Pending" value={summary.pending} icon="time-outline" color={colors.warning} />
          <KpiStatCard title="Approved" value={summary.approved} icon="checkmark-circle-outline" color={colors.success} />
          <KpiStatCard title="Rejected" value={summary.rejected} icon="close-circle-outline" color={colors.danger} />
        </View>

        {activeTab === 'submit' ? (
          <Card padding={spacing.md}>
            <Text style={styles.sectionTitle}>1. Verified Faculty Details</Text>
            <Text style={styles.verifiedMeta}>
              {profile?.fullName || 'Faculty'} • {profile?.employeeId || '--'} • {profile?.department || '--'}
            </Text>

            <Text style={[styles.sectionTitle, { marginTop: spacing.md }]}>2. Expense Details</Text>
            <TouchableOpacity style={styles.pickerBox} onPress={() => setPickerType('category')}>
              <View>
                <Text style={styles.pickerLbl}>Expense Category</Text>
                <Text style={styles.pickerVal}>{category}</Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={colors.primary} />
            </TouchableOpacity>

            <Input label="Expense Date (YYYY-MM-DD)" value={expenseDate} onChangeText={setExpenseDate} icon="calendar-outline" />
            <Input label="Amount (₹)" placeholder="0.00" keyboardType="numeric" value={amount} onChangeText={setAmount} icon="cash-outline" />

            <TouchableOpacity style={styles.pickerBox} onPress={() => setPickerType('payment')}>
              <View>
                <Text style={styles.pickerLbl}>Preferred Payment Method</Text>
                <Text style={styles.pickerVal}>{paymentMethod}</Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={colors.primary} />
            </TouchableOpacity>

            <Input label="Purpose / Description" placeholder="Academic purpose or conference details..." value={purpose} onChangeText={setPurpose} />
            <Input label="Receipt Reference / File Name" placeholder="e.g. Bill_9921.pdf" value={proofRef} onChangeText={setProofRef} icon="document-attach-outline" />
            <Input label="Additional Notes (Optional)" placeholder="GST bill reference..." value={notes} onChangeText={setNotes} />

            <View style={styles.declRow}>
              <Switch
                value={declaration}
                onValueChange={setDeclaration}
                trackColor={{ false: colors.border, true: colors.success }}
                thumbColor={colors.white}
              />
              <Text style={styles.declText}>
                I declare these expenses were incurred legitimately for institutional purposes.
              </Text>
            </View>

            <Button title="Submit Claim" variant="primary" loading={submitting} style={{ marginTop: spacing.md }} onPress={handleSubmit} />
          </Card>
        ) : (
          <>
            <View style={styles.filterRow}>
              {['ALL', 'Pending', 'Approved', 'Paid', 'Rejected'].map((st) => {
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

            {filteredClaims.map((c) => (
              <Card key={c.id || c.claimId} style={styles.claimCard} padding={spacing.md} onPress={() => setDetailClaim(c)}>
                <View style={styles.claimTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.claimId}>{c.claimId} • {c.category}</Text>
                    <Text style={styles.claimAmt}>₹{Number(c.amount || 0).toLocaleString('en-IN')}</Text>
                  </View>
                  <Badge text={c.status} variant={claimVariant(c.status)} />
                </View>
                <Text style={styles.claimPurpose} numberOfLines={2}>{c.purpose}</Text>
                <Text style={styles.claimMeta}>Expense Date: {String(c.expenseDate).slice(0, 10)}</Text>
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      <SelectSheetModal
        visible={pickerType === 'category'}
        title="Select Expense Category"
        options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
        selectedValue={category}
        onSelect={(item) => setCategory(item.value)}
        onClose={() => setPickerType(null)}
        searchable={false}
      />
      <SelectSheetModal
        visible={pickerType === 'payment'}
        title="Payment Method"
        options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
        selectedValue={paymentMethod}
        onSelect={(item) => setPaymentMethod(item.value)}
        onClose={() => setPickerType(null)}
        searchable={false}
      />

      <Modal visible={Boolean(detailClaim)} transparent animationType="slide" onRequestClose={() => setDetailClaim(null)}>
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Claim {detailClaim?.claimId}</Text>
              <TouchableOpacity onPress={() => setDetailClaim(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <DetailRow label="Category" value={detailClaim?.category} />
              <DetailRow label="Amount" value={`₹${Number(detailClaim?.amount || 0).toLocaleString('en-IN')}`} />
              <DetailRow label="Expense Date" value={String(detailClaim?.expenseDate || '').slice(0, 10)} />
              <DetailRow label="Payment Method" value={detailClaim?.paymentMethod} />
              <DetailRow label="Status" value={detailClaim?.status} />
              <DetailRow label="Account Ref" value={detailClaim?.accountReferenceId || '--'} />
              <DetailRow label="Proof" value={detailClaim?.proof?.name || 'Attached'} />
              <Text style={[styles.pickerLbl, { marginTop: spacing.md }]}>Purpose</Text>
              <Text style={styles.claimPurpose}>{detailClaim?.purpose}</Text>
            </View>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLbl}>{label}</Text>
      <Text style={styles.detailVal}>{value || '--'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  segmentWrap: { flexDirection: 'row', backgroundColor: colors.card, padding: spacing.xs + 2, margin: spacing.md, marginBottom: spacing.xs, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border },
  segmentBtn: { flex: 1, paddingVertical: spacing.sm, borderRadius: borderRadius.sm, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: colors.primary },
  segmentText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  segmentTextActive: { color: colors.white },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: spacing.sm },
  sectionTitle: { ...typography.title, fontSize: 15, marginBottom: spacing.xs },
  verifiedMeta: { ...typography.caption, color: colors.primary, fontWeight: '600', backgroundColor: colors.surface, padding: spacing.sm, borderRadius: borderRadius.sm },
  pickerBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, padding: spacing.md - 2, marginVertical: spacing.xs },
  pickerLbl: { fontSize: 11, color: colors.textSecondary, fontWeight: '600' },
  pickerVal: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 2 },
  declRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  declText: { flex: 1, fontSize: 12, color: colors.textSecondary },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  chip: { paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.xs + 2, borderRadius: borderRadius.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  claimCard: { marginBottom: spacing.xs + 2 },
  claimTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  claimId: { fontSize: 12, fontWeight: '700', color: colors.secondary },
  claimAmt: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 2 },
  claimPurpose: { fontSize: 13, color: colors.text, marginTop: spacing.xs },
  claimMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { ...typography.title, fontSize: 17 },
  modalBody: { padding: spacing.md, paddingBottom: spacing.xl },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  detailLbl: { fontSize: 13, color: colors.textSecondary },
  detailVal: { fontSize: 13, fontWeight: '700', color: colors.text },
});
