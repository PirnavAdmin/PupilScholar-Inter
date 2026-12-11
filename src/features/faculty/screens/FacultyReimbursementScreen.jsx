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
  TextInput,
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

function normalizeClaim(c, idx) {
  return {
    ...c,
    id: c.id ?? c.reimbursementClaimId ?? idx,
    claimId: c.claimNumber || c.claimId || `CLM-${c.id ?? idx}`,
    category: c.expenseCategory || c.category || 'Other',
    paymentMethod: c.preferredPaymentMethod || c.paymentMethod || '--',
    amount: Number(c.amount || 0),
    approvedAmount: c.approvedAmount !== undefined && c.approvedAmount !== null ? Number(c.approvedAmount) : null,
    status: c.status || 'Pending',
  };
}

export default function FacultyReimbursementScreen() {
  const { profile } = useFaculty();
  const [activeTab, setActiveTab] = useState('submit'); // 'submit' | 'my-claims'
  const [claims, setClaims] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Claim Form State
  const [category, setCategory] = useState('Teaching Materials');
  const [otherCategory, setOtherCategory] = useState('');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [otherPaymentMethod, setOtherPaymentMethod] = useState('');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');
  const [proofRef, setProofRef] = useState('');
  const [declaration, setDeclaration] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [pickerType, setPickerType] = useState(null); // 'category' | 'payment'
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailClaim, setDetailClaim] = useState(null);

  const loadClaims = useCallback(async () => {
    try {
      const res = await facultyApi.getMyClaims({ facultyId: profile?.employeeId });
      const raw = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.items)
        ? res.data.items
        : [];
      setClaims(raw.map(normalizeClaim));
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
    const totalAmount = claims.reduce((sum, c) => sum + Number(c.amount || 0), 0);
    const pending = claims.filter((c) => c.status === 'Pending' || c.status === 'Under Review').length;
    const approved = claims.filter((c) => c.status === 'Approved' || c.status === 'Paid').length;
    const rejected = claims.filter((c) => c.status === 'Rejected').length;
    return { total, totalAmount, pending, approved, rejected };
  }, [claims]);

  const resolvedCategory = category === 'Other' ? otherCategory.trim() : category;
  const resolvedPayment = paymentMethod === 'Other' ? otherPaymentMethod.trim() : paymentMethod;

  const validateForm = () => {
    if (category === 'Other' && !otherCategory.trim()) {
      Alert.alert('Validation', 'Please enter custom expense category.');
      return false;
    }
    if (paymentMethod === 'Other' && !otherPaymentMethod.trim()) {
      Alert.alert('Validation', 'Please enter custom payment method.');
      return false;
    }
    if (!expenseDate.trim() || !amount || Number(amount) <= 0) {
      Alert.alert('Validation', 'Please enter a valid expense date and amount > ₹0.');
      return false;
    }
    if (purpose.trim().length < 5) {
      Alert.alert('Validation', 'Purpose must be at least 5 characters.');
      return false;
    }
    if (!declaration) {
      Alert.alert('Validation', 'Please confirm the authenticity declaration.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      await facultyApi.submitReimbursementClaim({
        facultyId: profile?.employeeId,
        facultyName: profile?.fullName,
        department: profile?.department,
        designation: profile?.designation,
        expenseCategory: resolvedCategory || category,
        otherCategory: category === 'Other' ? otherCategory.trim() : undefined,
        expenseDate: expenseDate.trim(),
        amount: Number(amount),
        preferredPaymentMethod: resolvedPayment || paymentMethod,
        otherPaymentMethod: paymentMethod === 'Other' ? otherPaymentMethod.trim() : undefined,
        purpose: purpose.trim(),
        additionalNotes: notes.trim(),
        proof: { name: proofRef.trim() || 'Mobile_Receipt_Proof.jpg', type: 'image/jpeg' },
        declaration: true,
      });
      setPreviewOpen(false);
      setAmount('');
      setPurpose('');
      setNotes('');
      setProofRef('');
      setOtherCategory('');
      setOtherPaymentMethod('');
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

  const filterCategoryOptions = useMemo(() => {
    const set = new Set(['ALL']);
    claims.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [claims]);

  const filteredClaims = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return claims.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (q) {
        const hay = `${c.claimId} ${c.category} ${c.purpose} ${c.paymentMethod}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [claims, statusFilter, categoryFilter, searchQuery]);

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
          <KpiStatCard
            title="Total Claims"
            value={summary.total}
            subtitle={`₹${summary.totalAmount.toLocaleString('en-IN')}`}
            icon="receipt-outline"
            color={colors.primary}
          />
          <KpiStatCard title="Pending" value={summary.pending} subtitle="Awaiting review" icon="time-outline" color={colors.warning} />
          <KpiStatCard title="Approved" value={summary.approved} subtitle="Sanctioned / Paid" icon="checkmark-circle-outline" color={colors.success} />
          <KpiStatCard title="Rejected" value={summary.rejected} subtitle="Declined" icon="close-circle-outline" color={colors.danger} />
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

            {category === 'Other' && (
              <Input
                label="Specify Expense Category"
                placeholder="e.g. Lab Consumables"
                value={otherCategory}
                onChangeText={setOtherCategory}
              />
            )}

            <Input label="Expense Date (YYYY-MM-DD)" value={expenseDate} onChangeText={setExpenseDate} icon="calendar-outline" />
            <Input label="Amount (₹)" placeholder="0.00" keyboardType="numeric" value={amount} onChangeText={setAmount} icon="cash-outline" />

            <TouchableOpacity style={styles.pickerBox} onPress={() => setPickerType('payment')}>
              <View>
                <Text style={styles.pickerLbl}>Preferred Payment Method</Text>
                <Text style={styles.pickerVal}>{paymentMethod}</Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={colors.primary} />
            </TouchableOpacity>

            {paymentMethod === 'Other' && (
              <Input
                label="Specify Payment Method"
                placeholder="e.g. Demand Draft"
                value={otherPaymentMethod}
                onChangeText={setOtherPaymentMethod}
              />
            )}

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

            <View style={styles.actionRow}>
              <Button
                title="Preview Claim"
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => {
                  if (validateForm()) setPreviewOpen(true);
                }}
              />
              <Button
                title="Submit Claim"
                variant="primary"
                loading={submitting}
                style={{ flex: 1 }}
                onPress={handleSubmit}
              />
            </View>
          </Card>
        ) : (
          <>
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={colors.textMuted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search claim ID, category, or purpose..."
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
              />
            </View>

            <View style={styles.filterRow}>
              {['ALL', 'Pending', 'Under Review', 'Approved', 'Paid', 'Rejected'].map((st) => {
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

            {filterCategoryOptions.length > 1 && (
              <View style={styles.filterRow}>
                {filterCategoryOptions.map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.chip, active && styles.catChipActive]}
                      onPress={() => setCategoryFilter(cat)}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {filteredClaims.length === 0 ? (
              <Card padding={spacing.lg} style={{ alignItems: 'center' }}>
                <Ionicons name="receipt-outline" size={32} color={colors.textMuted} />
                <Text style={[styles.claimAmt, { fontSize: 15, marginTop: spacing.xs }]}>
                  No Matching Claims
                </Text>
              </Card>
            ) : (
              filteredClaims.map((c) => (
                <Card key={c.id || c.claimId} style={styles.claimCard} padding={spacing.md} onPress={() => setDetailClaim(c)}>
                  <View style={styles.claimTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.claimId}>{c.claimId} • {c.category}</Text>
                      <Text style={styles.claimAmt}>₹{Number(c.amount || 0).toLocaleString('en-IN')}</Text>
                    </View>
                    <Badge text={c.status} variant={claimVariant(c.status)} />
                  </View>
                  <Text style={styles.claimPurpose} numberOfLines={2}>{c.purpose}</Text>
                  <Text style={styles.claimMeta}>
                    Expense Date: {String(c.expenseDate).slice(0, 10)}
                    {c.approvedAmount !== null ? ` • Approved: ₹${c.approvedAmount.toLocaleString('en-IN')}` : ''}
                  </Text>
                </Card>
              ))
            )}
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

      {/* Preview Before Submit Modal */}
      <Modal visible={previewOpen} transparent animationType="slide" onRequestClose={() => setPreviewOpen(false)}>
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Preview Reimbursement Claim</Text>
              <TouchableOpacity onPress={() => setPreviewOpen(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <DetailRow label="Category" value={resolvedCategory} />
              <DetailRow label="Amount" value={`₹${Number(amount || 0).toLocaleString('en-IN')}`} />
              <DetailRow label="Expense Date" value={expenseDate} />
              <DetailRow label="Payment Method" value={resolvedPayment} />
              <DetailRow label="Proof Ref" value={proofRef.trim() || 'Mobile_Receipt_Proof.jpg'} />
              <Text style={[styles.pickerLbl, { marginTop: spacing.md }]}>Purpose</Text>
              <Text style={styles.claimPurpose}>{purpose}</Text>
              {notes.trim() ? (
                <>
                  <Text style={[styles.pickerLbl, { marginTop: spacing.sm }]}>Notes</Text>
                  <Text style={styles.claimPurpose}>{notes}</Text>
                </>
              ) : null}
              <Button
                title="Confirm & Submit Claim"
                variant="success"
                loading={submitting}
                style={{ marginTop: spacing.md }}
                onPress={handleSubmit}
              />
            </View>
          </SafeAreaView>
        </View>
      </Modal>

      {/* Detail Timeline Modal */}
      <Modal visible={Boolean(detailClaim)} transparent animationType="slide" onRequestClose={() => setDetailClaim(null)}>
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Claim {detailClaim?.claimId}</Text>
              <TouchableOpacity onPress={() => setDetailClaim(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <DetailRow label="Category" value={detailClaim?.category} />
              <DetailRow label="Claimed Amount" value={`₹${Number(detailClaim?.amount || 0).toLocaleString('en-IN')}`} />
              {detailClaim?.approvedAmount !== null && detailClaim?.approvedAmount !== undefined && (
                <DetailRow label="Approved Amount" value={`₹${Number(detailClaim.approvedAmount).toLocaleString('en-IN')}`} />
              )}
              <DetailRow label="Expense Date" value={String(detailClaim?.expenseDate || '').slice(0, 10)} />
              <DetailRow label="Payment Method" value={detailClaim?.paymentMethod} />
              <DetailRow label="Status" value={detailClaim?.status} />
              <DetailRow label="Account Ref" value={detailClaim?.accountReferenceId || '--'} />
              <DetailRow label="Reviewer" value={detailClaim?.approverName || detailClaim?.reviewedBy || '--'} />
              <DetailRow label="Proof" value={detailClaim?.proof?.name || detailClaim?.proofFileName || 'Attached'} />
              <Text style={[styles.pickerLbl, { marginTop: spacing.md }]}>Purpose</Text>
              <Text style={styles.claimPurpose}>{detailClaim?.purpose}</Text>
              {detailClaim?.clarificationNotes ? (
                <>
                  <Text style={[styles.pickerLbl, { marginTop: spacing.sm }]}>Clarification Notes</Text>
                  <Text style={styles.claimPurpose}>{detailClaim.clarificationNotes}</Text>
                </>
              ) : null}
              {detailClaim?.rejectionReason ? (
                <>
                  <Text style={[styles.pickerLbl, { marginTop: spacing.sm, color: colors.danger }]}>Rejection Reason</Text>
                  <Text style={[styles.claimPurpose, { color: colors.danger }]}>{detailClaim.rejectionReason}</Text>
                </>
              ) : null}
            </ScrollView>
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
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: spacing.sm, paddingVertical: 8, marginBottom: spacing.sm },
  searchInput: { flex: 1, ...typography.body, color: colors.text, paddingVertical: 0 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.sm },
  chip: { paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.xs + 2, borderRadius: borderRadius.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catChipActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  claimCard: { marginBottom: spacing.xs + 2 },
  claimTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  claimId: { fontSize: 12, fontWeight: '700', color: colors.secondary },
  claimAmt: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 2 },
  claimPurpose: { fontSize: 13, color: colors.text, marginTop: spacing.xs },
  claimMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '85%' },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { ...typography.title, fontSize: 17 },
  modalBody: { padding: spacing.md, paddingBottom: spacing.xl },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  detailLbl: { fontSize: 13, color: colors.textSecondary },
  detailVal: { fontSize: 13, fontWeight: '700', color: colors.text, maxWidth: '60%', textAlign: 'right' },
});
