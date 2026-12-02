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
import { driverApi } from '../services/driverApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function formatInr(amount) {
  if (amount == null || Number.isNaN(Number(amount))) return '--';
  return `₹ ${Number(amount).toLocaleString('en-IN')}`;
}

export default function DriverPayslipsScreen() {
  const [payslips, setPayslips] = useState([]);
  const [selectedSlip, setSelectedSlip] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadPayslips = useCallback(async () => {
    try {
      const res = await driverApi.getPayslips();
      setPayslips(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Unable to load payslips.');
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

  const openSlipDetail = async (slip) => {
    try {
      const res = await driverApi.getPayslipDetail(slip.payslipId);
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
          <Text style={styles.sectionTitle}>Monthly Payslips</Text>
        }
        renderItem={({ item }) => {
          const monthName = MONTHS[(Number(item.payrollMonth) || 1) - 1] || 'Month';
          return (
            <Card
              style={styles.card}
              padding={spacing.md}
              onPress={() => openSlipDetail(item)}
            >
              <View style={styles.topRow}>
                <View>
                  <Text style={styles.periodText}>
                    {monthName} {item.payrollYear}
                  </Text>
                  <Text style={styles.subText}>
                    Gross: {formatInr(item.grossSalary)} • Deductions: {formatInr(item.totalDeductions)}
                  </Text>
                </View>
                <Badge
                  text={item.payslipStatus || 'PAID'}
                  variant={item.payslipStatus === 'PAID' ? 'success' : 'info'}
                />
              </View>
              <View style={styles.bottomRow}>
                <Text style={styles.netLabel}>Net Credited</Text>
                <Text style={styles.netValue}>{formatInr(item.netSalary)}</Text>
              </View>
            </Card>
          );
        }}
        ListEmptyComponent={
          <Card padding={spacing.lg}>
            <Text style={styles.emptyText}>No payslips available yet.</Text>
          </Card>
        }
      />

      <Modal visible={!!selectedSlip} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>
              Payslip Breakdown — {MONTHS[(Number(selectedSlip?.payrollMonth) || 1) - 1]}{' '}
              {selectedSlip?.payrollYear}
            </Text>

            <Text style={styles.groupHeading}>Earnings</Text>
            <SlipRow label="Basic Pay" value={formatInr(selectedSlip?.basicPay)} />
            <SlipRow label="HRA" value={formatInr(selectedSlip?.hra)} />
            <SlipRow label="DA & Allowances" value={formatInr((selectedSlip?.da || 0) + (selectedSlip?.conveyanceAllowance || 0) + (selectedSlip?.medicalAllowance || 0))} />

            <Text style={[styles.groupHeading, { marginTop: spacing.md }]}>Deductions</Text>
            <SlipRow label="Provident Fund (PF)" value={formatInr(selectedSlip?.pf)} />
            <SlipRow label="Professional Tax & ESI" value={formatInr((selectedSlip?.professionalTax || 0) + (selectedSlip?.esi || 0))} />

            <View style={styles.netTotalBox}>
              <Text style={styles.netTotalLabel}>Net Salary</Text>
              <Text style={styles.netTotalValue}>{formatInr(selectedSlip?.netSalary)}</Text>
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
  groupHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  slipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  slipLabel: {
    ...typography.body,
    fontSize: 13,
    color: colors.textSecondary,
  },
  slipVal: {
    ...typography.body,
    fontSize: 13,
    fontWeight: '600',
  },
  netTotalBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
  },
  netTotalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.success,
  },
  netTotalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.success,
  },
});
