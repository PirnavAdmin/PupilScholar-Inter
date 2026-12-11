import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useAuth } from '../../../context/AuthContext';
import wardenApi, { asArray } from '../services/wardenApi';
import {
  formatCurrencyInr,
  formatDateShort,
  readVal,
  statusBadgeVariant,
  todayIsoDate,
} from '../utils/wardenHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const CATEGORIES = ['Office Supplies', 'Equipment', 'Travel', 'Food', 'Other'];
const PAYMENT_MODES = ['Personal funds', 'Authorized advance', 'Bank Transfer', 'UPI'];

export default function WardenReimbursementsScreen() {
  const { user } = useAuth();
  const [claims, setClaims] = useState([]);
  const [summary, setSummary] = useState({});
  const [expenseDate, setExpenseDate] = useState(todayIsoDate);
  const [category, setCategory] = useState('Office Supplies');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Personal funds');
  const [purpose, setPurpose] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const [cRes, sRes] = await Promise.allSettled([
        wardenApi.getMyClaims(),
        wardenApi.getReimbursementSummary(),
      ]);
      if (cRes.status === 'fulfilled') setClaims(asArray(cRes.value.data));
      if (sRes.status === 'fulfilled') setSummary(sRes.value.data || {});
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleSubmit = async () => {
    const numAmt = Number(amount || 0);
    if (Number.isNaN(numAmt) || numAmt <= 0 || !purpose.trim()) {
      Alert.alert('Invalid Entry', 'Enter a positive amount and business purpose.');
      return;
    }
    try {
      setBusy(true);
      await wardenApi.submitReimbursementClaim({
        facultyId: user?.staffId || user?.id,
        facultyName: user?.name || user?.fullName || 'Hostel Warden',
        department: user?.department || 'Hostel',
        designation: user?.designation || 'Hostel Warden',
        expenseDate,
        expenseCategory: category,
        category,
        amount: numAmt,
        paymentMethod,
        preferredPaymentMethod: paymentMethod,
        purpose: purpose.trim(),
        description: purpose.trim(),
        declaration: true,
      });
      setAmount('');
      setPurpose('');
      await loadData(false);
      Alert.alert('Submitted', 'Hostel reimbursement claim created.');
    } catch (err) {
      Alert.alert('Submission Failed', err?.message || 'Unable to submit claim.');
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
      <View style={styles.summaryRow}>
        <Card style={styles.summaryTile}>
          <Text style={styles.sumLabel}>Submitted</Text>
          <Text style={styles.sumVal}>{formatCurrencyInr(summary?.totalClaimedAmount ?? 0)}</Text>
        </Card>
        <Card style={styles.summaryTile}>
          <Text style={styles.sumLabel}>Approved</Text>
          <Text style={[styles.sumVal, { color: colors.success }]}>
            {formatCurrencyInr(summary?.totalApprovedAmount ?? 0)}
          </Text>
        </Card>
      </View>

      <Card style={styles.card}>
        <Text style={styles.title}>Submit Hostel Expense Claim</Text>
        <View style={styles.chipWrap}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity
              key={c}
              style={[styles.chip, category === c && styles.chipActive]}
              onPress={() => setCategory(c)}
            >
              <Text style={[styles.chipText, category === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input label="Expense Date (YYYY-MM-DD)" value={expenseDate} onChangeText={setExpenseDate} />
        <Input
          label="Amount (INR)"
          keyboardType="numeric"
          placeholder="e.g. 850"
          value={amount}
          onChangeText={setAmount}
        />

        <View style={styles.chipWrap}>
          {PAYMENT_MODES.map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.chip, paymentMethod === m && styles.chipActive]}
              onPress={() => setPaymentMethod(m)}
            >
              <Text style={[styles.chipText, paymentMethod === m && styles.chipTextActive]}>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="Purpose / Hostel Justification"
          placeholder="e.g. Emergency plumbing / bulb replacement for Block A"
          value={purpose}
          onChangeText={setPurpose}
        />

        <Button
          title={busy ? 'Submitting...' : 'Submit Claim'}
          onPress={handleSubmit}
          disabled={busy}
        />
      </Card>

      <Text style={styles.sectionTitle}>My Expense Claims ({claims.length})</Text>
      {claims.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No reimbursement claims submitted yet.</Text>
        </Card>
      ) : (
        claims.map((cl, idx) => (
          <Card key={cl.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>
                  {formatCurrencyInr(cl.amount)} • {readVal(cl, 'expenseCategory', 'category')}
                </Text>
                <Text style={styles.subText}>
                  {formatDateShort(cl.expenseDate)} • {readVal(cl, 'purpose', 'description')}
                </Text>
              </View>
              <Badge
                label={readVal(cl, 'status')}
                variant={statusBadgeVariant(cl.status)}
              />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  summaryRow: { flexDirection: 'row', gap: spacing.sm },
  summaryTile: { flex: 1, padding: spacing.sm },
  sumLabel: { ...typography.caption, color: colors.textMuted },
  sumVal: { fontSize: 18, fontWeight: '800', color: colors.primary, marginTop: 2 },
  card: { padding: 14, gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  sectionTitle: { ...typography.title, fontSize: 15, color: colors.text, marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
