import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import { transportManagerApi } from '../services/transportManagerApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatInr(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return '--';
  return `₹ ${Number(amount).toLocaleString('en-IN')}`;
}

export default function TransportPayslipsScreen() {
  const [payslips, setPayslips] = useState([]);
  const [selectedSlip, setSelectedSlip] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadPayslips = useCallback(async () => {
    try {
      const res = await transportManagerApi.getPayslips();
      setPayslips(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load payslips.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPayslips();
    }, [loadPayslips])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPayslips();
    setRefreshing(false);
  };

  const openDetail = async (slip) => {
    try {
      const res = await transportManagerApi.getPayslipDetail(slip.payslipId);
      setSelectedSlip(res.data || slip);
    } catch {
      setSelectedSlip(slip);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={payslips}
        keyExtractor={(item) => String(item.payslipId)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <Text style={styles.sectionTitle}>Salary & Payslips</Text>
        }
        renderItem={({ item }) => {
          const monthName = MONTHS[(Number(item.payrollMonth) || 1) - 1] || 'Month';
          return (
            <Card style={styles.card} padding={spacing.md} onPress={() => openDetail(item)}>
              <View style={styles.topRow}>
                <View>
                  <Text style={styles.periodText}>
                    {monthName} {item.payrollYear}
                  </Text>
                  <Text style={styles.subText}>
                    Gross: {formatInr(item.grossSalary)} • Deductions: {formatInr(item.totalDeductions)}
                  </Text>
                </View>
                <Badge text={item.payslipStatus || 'PAID'} variant="success" />
              </View>
              <View style={styles.bottomRow}>
                <Text style={styles.netLabel}>Net Salary</Text>
                <Text style={styles.netValue}>{formatInr(item.netSalary)}</Text>
              </View>
            </Card>
          );
        }}
        ListEmptyComponent={
          <Card padding={spacing.lg}>
            <Text style={styles.emptyText}>No salary payslips generated yet.</Text>
          </Card>
        }
      />

      <Modal visible={!!selectedSlip} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>
              Salary Breakdown — {MONTHS[(Number(selectedSlip?.payrollMonth) || 1) - 1]}{' '}
              {selectedSlip?.payrollYear}
            </Text>
            <SlipRow label="Basic Pay" value={formatInr(selectedSlip?.basicPay)} />
            <SlipRow label="HRA" value={formatInr(selectedSlip?.hra)} />
            <SlipRow
              label="Allowances (DA / Conveyance / Medical)"
              value={formatInr(
                (selectedSlip?.da || 0) +
                  (selectedSlip?.conveyanceAllowance || 0) +
                  (selectedSlip?.medicalAllowance || 0)
              )}
            />
            <SlipRow label="Total Deductions (PF / PT / TDS)" value={formatInr(selectedSlip?.totalDeductions)} />
            <View style={styles.netBox}>
              <Text style={styles.netBoxLabel}>Net Paid</Text>
              <Text style={styles.netBoxValue}>{formatInr(selectedSlip?.netSalary)}</Text>
            </View>
            <Button
              title="Close"
              variant="primary"
              onPress={() => setSelectedSlip(null)}
              style={{ marginTop: spacing.md }}
            />
          </Card>
        </View>
      </Modal>
    </View>
  );
}

function SlipRow({ label, value }) {
  return (
    <View style={styles.slipRow}>
      <Text style={styles.slipLabel}>{label}</Text>
      <Text style={styles.slipVal}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  card: {
    marginBottom: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  periodText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  subText: {
    ...typography.caption,
    marginTop: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  netLabel: {
    ...typography.subtitle,
    fontSize: 13,
  },
  netValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.success,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    borderRadius: borderRadius.lg,
  },
  modalTitle: {
    ...typography.title,
    fontSize: 17,
    marginBottom: spacing.md,
  },
  slipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  slipLabel: {
    ...typography.body,
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
    marginRight: spacing.sm,
  },
  slipVal: {
    ...typography.body,
    fontSize: 13,
    fontWeight: '600',
  },
  netBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
  },
  netBoxLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.success,
  },
  netBoxValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.success,
  },
});
