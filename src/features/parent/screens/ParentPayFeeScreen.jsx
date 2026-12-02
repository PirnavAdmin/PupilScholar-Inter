import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';
import { useParent, formatParentDate } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';
import ActiveChildBanner from '../components/ActiveChildBanner';
import ParentSheetModal from '../components/ParentSheetModal';

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

export default function ParentPayFeeScreen({ navigation }) {
  const { availableChildren, activeChildId, setActiveChildId, child, childFee, refreshActiveChild } = useParent();

  const [step, setStep] = useState(1);
  const [childPickerVisible, setChildPickerVisible] = useState(false);
  const [scope, setScope] = useState('full'); // 'full' | 'partial' | 'installment'
  const [customAmount, setCustomAmount] = useState('');
  const [selectedScheduleId, setSelectedScheduleId] = useState(null);
  const [mode, setMode] = useState('UPI'); // 'UPI' | 'GATEWAY' | 'UTR'

  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState(null);
  const [receiptInfo, setReceiptInfo] = useState(null);

  // Bank Transfer / UTR fields
  const [utrNumber, setUtrNumber] = useState('');
  const [bankAppName, setBankAppName] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [remarks, setRemarks] = useState('');
  const [proofNote, setProofNote] = useState('');

  const fee = childFee || child?.fees || {};
  const pending = Number(fee.pending ?? 0);
  const schedules = Array.isArray(fee.schedules) ? fee.schedules : [];

  useEffect(() => {
    if (schedules.length > 0 && !selectedScheduleId) {
      setSelectedScheduleId(schedules[0].id || schedules[0].scheduleId);
    }
  }, [schedules]);

  const payableAmount = useMemo(() => {
    if (scope === 'full') return pending;
    if (scope === 'installment') {
      const sch = schedules.find((s) => (s.id || s.scheduleId) === selectedScheduleId);
      return Number(sch?.pendingAmount ?? sch?.amount ?? pending);
    }
    const parsed = Number(customAmount || 0);
    return Number.isNaN(parsed) ? 0 : parsed;
  }, [scope, pending, customAmount, schedules, selectedScheduleId]);

  const childOptions = useMemo(
    () =>
      availableChildren.map((c) => ({
        label: c.name,
        subtitle: `Due ${formatCurrency(c.fees?.pending ?? 0)}`,
        value: c.id,
      })),
    [availableChildren]
  );

  const validateStep1 = () => {
    if (!child) {
      Alert.alert('Select Student', 'No active child record loaded.');
      return false;
    }
    if (pending <= 0) {
      Alert.alert('No Pending Balance', 'All fees for this student are already paid.');
      return false;
    }
    if (scope === 'partial') {
      if (payableAmount < 1000 || payableAmount > pending) {
        Alert.alert('Invalid Amount', `Partial payment must be between ₹1,000 and ${formatCurrency(pending)}.`);
        return false;
      }
    } else if (payableAmount <= 0) {
      Alert.alert('Invalid Amount', 'Payable amount must be greater than ₹0.');
      return false;
    }
    return true;
  };

  const handleProceedToPayment = async () => {
    if (!validateStep1()) return;
    if (mode === 'UTR') {
      setStep(2);
      return;
    }

    setSubmitting(true);
    try {
      const order = await parentApi.createPaymentOrder({
        studentId: child.id,
        studentFeeId: fee.studentFeeId || undefined,
        amount: payableAmount,
        paymentMethod: mode === 'UPI' ? 'UPI_QR' : 'ONLINE_GATEWAY',
        installmentId: scope === 'installment' ? selectedScheduleId : undefined,
      });
      setOrderResult(order);
      setStep(2);
    } catch (e) {
      Alert.alert('Payment Order Error', e?.message || 'Unable to initiate payment order on the server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOrderStatus = async () => {
    const feePaymentId = orderResult?.feePaymentId || orderResult?.id || orderResult?.paymentId;
    if (!feePaymentId) {
      Alert.alert('Unavailable', 'No gateway payment ID returned for status check.');
      return;
    }
    setSubmitting(true);
    try {
      const statusRes = await parentApi.getPaymentStatus(feePaymentId);
      const status = String(statusRes?.status || statusRes?.paymentStatus || '').toUpperCase();
      if (status.includes('SUCCESS') || status.includes('PAID') || status.includes('COMPLETE')) {
        await refreshActiveChild();
        setReceiptInfo({
          reference: statusRes?.receiptNumber || statusRes?.transactionId || feePaymentId,
          amount: payableAmount,
          mode,
          status: 'Confirmed',
        });
        setStep(3);
      } else {
        Alert.alert('Payment Status', `Current status: ${status || 'Pending confirmation'}`);
      }
    } catch (e) {
      Alert.alert('Status Check Failed', e?.message || 'Could not query gateway payment status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyGatewayOrder = async () => {
    setSubmitting(true);
    try {
      const res = await parentApi.verifyPayment({
        feePaymentId: orderResult?.feePaymentId || orderResult?.id,
        orderId: orderResult?.orderId || orderResult?.gatewayOrderId,
        studentId: child?.id,
      });
      await refreshActiveChild();
      setReceiptInfo({
        reference: res?.receiptNumber || res?.transactionId || orderResult?.orderId || 'VERIFIED',
        amount: payableAmount,
        mode,
        status: res?.status || 'Confirmed',
      });
      setStep(3);
    } catch (e) {
      Alert.alert('Verification Pending', e?.message || 'Payment has not yet been confirmed by gateway.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitUtr = async () => {
    const cleanUtr = utrNumber.trim();
    if (cleanUtr.length < 6 || cleanUtr.length > 100) {
      Alert.alert('Invalid UTR', 'Please enter a valid UTR / Transaction Reference (6 to 100 characters).');
      return;
    }
    if (!bankAppName.trim()) {
      Alert.alert('Bank / App Required', 'Please specify the bank or UPI app used for transfer.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await parentApi.submitUtrVerification({
        studentId: child.id,
        studentFeeId: fee.studentFeeId || undefined,
        amount: payableAmount,
        utrNumber: cleanUtr,
        bankName: bankAppName.trim(),
        paymentDate,
        remarks: [remarks.trim(), proofNote.trim() ? `Proof: ${proofNote.trim()}` : ''].filter(Boolean).join(' | '),
      });
      await refreshActiveChild();
      setReceiptInfo({
        reference: res?.referenceNumber || cleanUtr,
        amount: payableAmount,
        mode: 'Bank Transfer / UTR',
        status: res?.status || 'Submitted for Accounts Verification',
      });
      setStep(3);
    } catch (e) {
      Alert.alert('UTR Submission Failed', e?.message || 'Could not submit UTR verification.');
    } finally {
      setSubmitting(false);
    }
  };

  const upiUri = orderResult?.upiLink || orderResult?.upiUri || orderResult?.paymentUrl || '';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <ActiveChildBanner />

      <View style={styles.stepBar}>
        {[1, 2, 3].map((s) => (
          <View key={s} style={[styles.stepPill, step === s && styles.stepPillActive, step > s && styles.stepPillDone]}>
            <Text style={[styles.stepText, (step === s || step > s) && { color: colors.white }]}>
              {s}. {s === 1 ? 'Amount & Mode' : s === 2 ? 'Complete Pay' : 'Confirmation'}
            </Text>
          </View>
        ))}
      </View>

      {step === 1 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>1. Select Student & Fee Scope</Text>
          <TouchableOpacity style={styles.selectBox} onPress={() => setChildPickerVisible(true)}>
            <View>
              <Text style={styles.selectLabel}>Paying For</Text>
              <Text style={styles.selectValue}>{child?.name || 'Choose Student'} (Pending: {formatCurrency(pending)})</Text>
            </View>
            <Ionicons name="chevron-down" size={18} color={colors.primary} />
          </TouchableOpacity>

          <Text style={styles.fieldLabel}>Payment Scope</Text>
          <View style={styles.chipGroup}>
            <TouchableOpacity style={[styles.chip, scope === 'full' && styles.chipActive]} onPress={() => setScope('full')}>
              <Text style={[styles.chipText, scope === 'full' && styles.chipTextActive]}>Full Due ({formatCurrency(pending)})</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.chip, scope === 'partial' && styles.chipActive]} onPress={() => setScope('partial')}>
              <Text style={[styles.chipText, scope === 'partial' && styles.chipTextActive]}>Partial ({'>='} ₹1,000)</Text>
            </TouchableOpacity>
            {schedules.length > 0 && (
              <TouchableOpacity style={[styles.chip, scope === 'installment' && styles.chipActive]} onPress={() => setScope('installment')}>
                <Text style={[styles.chipText, scope === 'installment' && styles.chipTextActive]}>Installment</Text>
              </TouchableOpacity>
            )}
          </View>

          {scope === 'partial' && (
            <View style={{ marginTop: spacing.sm }}>
              <Text style={styles.fieldLabel}>Enter Partial Amount (₹)</Text>
              <TextInput
                style={styles.input}
                value={customAmount}
                onChangeText={setCustomAmount}
                keyboardType="numeric"
                placeholder={`Minimum 1000, Max ${pending}`}
              />
            </View>
          )}

          {scope === 'installment' && schedules.length > 0 && (
            <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
              {schedules.map((sch) => {
                const sid = sch.id || sch.scheduleId;
                const active = sid === selectedScheduleId;
                return (
                  <TouchableOpacity
                    key={sid}
                    style={[styles.scheduleRow, active && styles.scheduleRowActive]}
                    onPress={() => setSelectedScheduleId(sid)}
                  >
                    <Text style={styles.scheduleTitle}>{sch.installmentName || sch.title || 'Installment'}</Text>
                    <Text style={styles.scheduleAmt}>{formatCurrency(sch.pendingAmount ?? sch.amount)}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <Text style={[styles.fieldLabel, { marginTop: spacing.md }]}>Payment Mode</Text>
          {[
            { id: 'UPI', title: 'Dynamic UPI QR / UPI App', desc: 'Instant server order with GPay, PhonePe, Paytm' },
            { id: 'GATEWAY', title: 'Card / NetBanking', desc: 'Create live payment gateway checkout order' },
            { id: 'UTR', title: 'Bank Transfer / NEFT / UTR', desc: 'Submit UTR reference for Accounts verification' },
          ].map((m) => (
            <TouchableOpacity
              key={m.id}
              style={[styles.modeCard, mode === m.id && styles.modeCardActive]}
              onPress={() => setMode(m.id)}
            >
              <Ionicons
                name={mode === m.id ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={mode === m.id ? colors.primary : colors.textMuted}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.modeTitle}>{m.title}</Text>
                <Text style={styles.modeDesc}>{m.desc}</Text>
              </View>
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleProceedToPayment}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryBtnText}>Continue · {formatCurrency(payableAmount)}</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {step === 2 && mode !== 'UTR' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>2. Complete {mode === 'UPI' ? 'UPI' : 'Gateway'} Payment</Text>
          <Text style={styles.orderAmount}>{formatCurrency(payableAmount)}</Text>
          <Text style={styles.orderMeta}>
            Order ID: {orderResult?.orderId || orderResult?.gatewayOrderId || orderResult?.feePaymentId || 'Generated'}
          </Text>
          {!!upiUri && (
            <TouchableOpacity
              style={styles.upiBtn}
              onPress={() => Linking.openURL(upiUri).catch(() => Alert.alert('UPI App', 'No compatible UPI app found on this device.'))}
            >
              <Ionicons name="open-outline" size={18} color={colors.white} />
              <Text style={styles.primaryBtnText}>Open Installed UPI App</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.primaryBtn} onPress={handleCheckOrderStatus} disabled={submitting}>
            {submitting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryBtnText}>Check Live Payment Status</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleVerifyGatewayOrder} disabled={submitting}>
            <Text style={styles.secondaryBtnText}>Verify Gateway Transaction</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkBtn} onPress={() => setStep(1)}>
            <Text style={styles.linkBtnText}>Change Amount or Payment Mode</Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 2 && mode === 'UTR' && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>2. Submit Bank Transfer / UTR Proof</Text>
          <Text style={styles.fieldLabel}>Amount Transferred</Text>
          <Text style={styles.staticAmt}>{formatCurrency(payableAmount)}</Text>

          <Text style={styles.fieldLabel}>UTR / Transaction Reference (6–100 chars) *</Text>
          <TextInput style={styles.input} value={utrNumber} onChangeText={setUtrNumber} placeholder="Enter UTR or Ref No." autoCapitalize="characters" />

          <Text style={styles.fieldLabel}>Bank Name or Payment App *</Text>
          <TextInput style={styles.input} value={bankAppName} onChangeText={setBankAppName} placeholder="e.g. HDFC Bank / SBI / PhonePe" />

          <Text style={styles.fieldLabel}>Transfer Date (YYYY-MM-DD)</Text>
          <TextInput style={styles.input} value={paymentDate} onChangeText={setPaymentDate} placeholder="YYYY-MM-DD" />

          <Text style={styles.fieldLabel}>Proof URL / Note (Optional)</Text>
          <TextInput style={styles.input} value={proofNote} onChangeText={setProofNote} placeholder="Optional reference link or slip code" />

          <Text style={styles.fieldLabel}>Remarks</Text>
          <TextInput style={[styles.input, { height: 70, textAlignVertical: 'top' }]} value={remarks} onChangeText={setRemarks} multiline placeholder="Any notes for Accounts team" />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmitUtr} disabled={submitting}>
            {submitting ? <ActivityIndicator color={colors.white} /> : <Text style={styles.primaryBtnText}>Submit UTR for Verification</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkBtn} onPress={() => setStep(1)}>
            <Text style={styles.linkBtnText}>Back to Step 1</Text>
          </TouchableOpacity>
        </View>
      )}

      {step === 3 && (
        <View style={styles.card}>
          <View style={styles.successHeader}>
            <Ionicons name="checkmark-circle" size={52} color={colors.success} />
            <Text style={styles.successTitle}>{receiptInfo?.status || 'Submitted'}</Text>
            <Text style={styles.orderAmount}>{formatCurrency(receiptInfo?.amount ?? payableAmount)}</Text>
          </View>
          <Text style={styles.summaryLine}>Student: {child?.name || '—'}</Text>
          <Text style={styles.summaryLine}>Reference / Receipt: {receiptInfo?.reference || '—'}</Text>
          <Text style={styles.summaryLine}>Mode: {receiptInfo?.mode || mode}</Text>
          <Text style={styles.summaryLine}>Recorded On: {formatParentDate(new Date().toISOString())}</Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.navigate('ParentDrawer', { screen: 'ParentTabs', params: { screen: 'FeesTab' } })}
          >
            <Text style={styles.primaryBtnText}>Back to Fee Ledger</Text>
          </TouchableOpacity>
        </View>
      )}

      <ParentSheetModal
        visible={childPickerVisible}
        title="Select Student"
        options={childOptions}
        selectedValue={activeChildId}
        onSelect={(v) => setActiveChildId(v)}
        onClose={() => setChildPickerVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  stepBar: { flexDirection: 'row', gap: 6, marginBottom: spacing.md },
  stepPill: { flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingVertical: 8, paddingHorizontal: 4, alignItems: 'center' },
  stepPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepPillDone: { backgroundColor: colors.success, borderColor: colors.success },
  stepText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary, textAlign: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  selectBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.sm + 4, borderWidth: 1, borderColor: colors.border },
  selectLabel: { fontSize: 11, color: colors.textSecondary },
  selectValue: { fontSize: 13, fontWeight: '700', color: colors.text, marginTop: 2 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: spacing.sm + 2, marginBottom: 4 },
  chipGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.full, paddingHorizontal: spacing.sm + 4, paddingVertical: 7, backgroundColor: colors.surface },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.text },
  chipTextActive: { color: colors.white },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, padding: spacing.sm + 2, fontSize: 14, color: colors.text, backgroundColor: colors.surface },
  scheduleRow: { flexDirection: 'row', justifyContent: 'space-between', padding: spacing.sm + 2, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border },
  scheduleRowActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  scheduleTitle: { fontSize: 13, fontWeight: '600', color: colors.text },
  scheduleAmt: { fontSize: 13, fontWeight: '700', color: colors.primary },
  modeCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, padding: spacing.sm + 4, marginTop: spacing.xs },
  modeCardActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  modeTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  modeDesc: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.sm + 5, alignItems: 'center', marginTop: spacing.md },
  upiBtn: { flexDirection: 'row', justifyContent: 'center', gap: 8, backgroundColor: colors.success, borderRadius: borderRadius.md, paddingVertical: spacing.sm + 5, alignItems: 'center', marginTop: spacing.md },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: colors.white },
  secondaryBtn: { borderWidth: 1, borderColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.sm + 3, alignItems: 'center', marginTop: spacing.sm },
  secondaryBtnText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  linkBtn: { alignItems: 'center', marginTop: spacing.md },
  linkBtnText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  orderAmount: { fontSize: 26, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: spacing.sm },
  orderMeta: { fontSize: 12, color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
  staticAmt: { fontSize: 18, fontWeight: '800', color: colors.primary },
  successHeader: { alignItems: 'center', marginBottom: spacing.md },
  successTitle: { ...typography.subtitle, color: colors.success, marginTop: spacing.xs },
  summaryLine: { fontSize: 13, color: colors.text, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.border },
});
