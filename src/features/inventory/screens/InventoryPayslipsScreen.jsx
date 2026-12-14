import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { useAuth } from '../../../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import inventoryApi from '../services/inventoryApi';
import { formatCurrencyInr, inventoryBadgeVariant } from '../utils/inventoryHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

function periodTitle(slip) {
  const m = Number(slip?.month || 1);
  const y = Number(slip?.year || new Date().getFullYear());
  return new Date(y, m - 1, 1).toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

export default function InventoryPayslipsScreen() {
  const { user } = useAuth();
  const { profile } = useInventory();

  const [payslips, setPayslips] = useState([]);
  const [yearFilter, setYearFilter] = useState('ALL');
  const [selectedSlip, setSelectedSlip] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setRefreshing(true);
    setError('');
    try {
      const staffId = profile?.staffId || user?.staffId || user?.id;
      const empCode = profile?.employeeId || user?.identifier;
      const list = await inventoryApi.getMyPayslips(staffId, empCode);
      setPayslips(list);
    } catch (err) {
      setError(err?.message || 'Unable to load payslips.');
    } finally {
      setRefreshing(false);
    }
  }, [profile?.staffId, profile?.employeeId, user?.staffId, user?.id, user?.identifier]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const years = useMemo(
    () => ['ALL', ...Array.from(new Set(payslips.map((p) => String(p.year))))],
    [payslips]
  );

  const filtered = useMemo(
    () => payslips.filter((p) => yearFilter === 'ALL' || String(p.year) === yearFilter),
    [payslips, yearFilter]
  );

  const openDetail = async (slip) => {
    setSelectedSlip(slip);
    try {
      const full = await inventoryApi.getPayslipById(slip.id);
      setSelectedSlip(full);
    } catch {
      // keep existing normalized fields
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadData} colors={[colors.primary]} />
      }
    >
      {error ? (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
        </Card>
      ) : null}

      <View style={styles.chipWrap}>
        {years.map((y) => (
          <TouchableOpacity
            key={y}
            style={[styles.chip, yearFilter === y && styles.chipActive]}
            onPress={() => setYearFilter(y)}
          >
            <Text style={[styles.chipText, yearFilter === y && styles.chipTextActive]}>
              {y === 'ALL' ? `All Years (${payslips.length})` : y}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No payroll statements available yet.</Text>
        </Card>
      ) : (
        filtered.map((slip, idx) => (
          <Card key={slip.id || idx} style={styles.card} onPress={() => openDetail(slip)}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{periodTitle(slip)}</Text>
                <Text style={styles.subText}>
                  Gross: {formatCurrencyInr(slip.gross)} • Deductions:{' '}
                  {formatCurrencyInr(slip.totalDeductions)}
                </Text>
                <Text style={styles.netText}>Net Pay: {formatCurrencyInr(slip.net)}</Text>
              </View>
              <Badge text={slip.status} variant={inventoryBadgeVariant(slip.status)} />
            </View>
          </Card>
        ))
      )}

      <Modal
        visible={Boolean(selectedSlip)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedSlip(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScroll}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.modalTitle}>
                  Payslip • {selectedSlip ? periodTitle(selectedSlip) : ''}
                </Text>
                <TouchableOpacity onPress={() => setSelectedSlip(null)}>
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.sectionHeading}>Earnings</Text>
              {(selectedSlip?.earnings || []).map(([label, val]) => (
                <View key={label} style={styles.kvRow}>
                  <Text style={styles.kvKey}>{label}</Text>
                  <Text style={styles.kvVal}>{formatCurrencyInr(val)}</Text>
                </View>
              ))}
              <View style={styles.kvTotalRow}>
                <Text style={styles.kvTotalLabel}>Gross Salary</Text>
                <Text style={styles.kvTotalVal}>{formatCurrencyInr(selectedSlip?.gross)}</Text>
              </View>

              <Text style={styles.sectionHeading}>Deductions</Text>
              {(selectedSlip?.deductions || []).map(([label, val]) => (
                <View key={label} style={styles.kvRow}>
                  <Text style={styles.kvKey}>{label}</Text>
                  <Text style={styles.kvVal}>{formatCurrencyInr(val)}</Text>
                </View>
              ))}
              <View style={styles.kvTotalRow}>
                <Text style={styles.kvTotalLabel}>Total Deductions</Text>
                <Text style={styles.kvTotalVal}>
                  {formatCurrencyInr(selectedSlip?.totalDeductions)}
                </Text>
              </View>

              <View style={styles.netBanner}>
                <Text style={styles.netBannerLabel}>Net Salary Payable</Text>
                <Text style={styles.netBannerVal}>{formatCurrencyInr(selectedSlip?.net)}</Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  errorCard: { padding: 14, backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' },
  errorText: { ...typography.caption, color: colors.danger },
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
  card: { padding: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  netText: { fontSize: 13, fontWeight: '800', color: colors.success, marginTop: 4 },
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
  modalScroll: { gap: 8 },
  modalTitle: { ...typography.title, color: colors.text },
  sectionHeading: { ...typography.subtitle, color: colors.text, marginTop: 8 },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  kvKey: { ...typography.caption, color: colors.textSecondary },
  kvVal: { ...typography.body, fontSize: 13, fontWeight: '600' },
  kvTotalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4 },
  kvTotalLabel: { ...typography.subtitle, fontSize: 13 },
  kvTotalVal: { ...typography.subtitle, color: colors.primary },
  netBanner: {
    marginTop: 8,
    padding: 12,
    borderRadius: borderRadius.md,
    backgroundColor: colors.successLight,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  netBannerLabel: { fontSize: 13, fontWeight: '700', color: colors.text },
  netBannerVal: { fontSize: 16, fontWeight: '800', color: colors.success },
});
