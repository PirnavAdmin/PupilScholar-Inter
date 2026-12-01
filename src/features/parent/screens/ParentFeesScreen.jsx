import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { useParent } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';
import { colors, spacing, typography } from '../../../utils/theme';

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export default function ParentFeesScreen() {
  const { activeChild, activeChildId } = useParent();
  const [feeData, setFeeData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadFees = useCallback(async () => {
    if (!activeChildId) return;
    try {
      const res = await parentApi.getFeeDetails(activeChildId);
      setFeeData(res.data);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load fee details.');
    }
  }, [activeChildId]);

  useFocusEffect(
    useCallback(() => {
      loadFees();
    }, [loadFees])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFees();
    setRefreshing(false);
  };

  const totalFee = feeData?.totalFee ?? activeChild?.totalFee ?? 0;
  const paidAmount = feeData?.paidAmount ?? activeChild?.paidAmount ?? 0;
  const pendingDue = feeData?.pendingDue ?? activeChild?.pendingDue ?? 0;
  const transactions = feeData?.transactions || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Card style={styles.summaryCard} padding={spacing.lg}>
        <Text style={styles.childSub}>
          Fee Account — {activeChild?.name || 'Student'}
        </Text>
        <View style={styles.summaryRow}>
          <View style={styles.col}>
            <Text style={styles.label}>Total Fee</Text>
            <Text style={styles.val}>{formatInr(totalFee)}</Text>
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Paid</Text>
            <Text style={[styles.val, { color: colors.success }]}>
              {formatInr(paidAmount)}
            </Text>
          </View>
          <View style={styles.col}>
            <Text style={styles.label}>Due</Text>
            <Text
              style={[
                styles.val,
                { color: pendingDue > 0 ? colors.danger : colors.textSecondary },
              ]}
            >
              {formatInr(pendingDue)}
            </Text>
          </View>
        </View>
      </Card>

      <Text style={styles.sectionTitle}>Fee Ledger & Receipts</Text>
      {transactions.map((txn, idx) => (
        <Card key={txn.id || idx} style={styles.txnCard} padding={spacing.md}>
          <View style={styles.txnRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.txnTitle}>{txn.title}</Text>
              <Text style={styles.txnMeta}>
                {txn.date} • {txn.mode}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.txnAmount}>{formatInr(txn.amount)}</Text>
              <Badge
                text={txn.status}
                variant={txn.status === 'Paid' ? 'success' : 'warning'}
                style={{ marginTop: 4 }}
              />
            </View>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  summaryCard: {
    marginBottom: spacing.md,
  },
  childSub: {
    ...typography.subtitle,
    marginBottom: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  col: {
    flex: 1,
    alignItems: 'center',
  },
  label: {
    ...typography.caption,
  },
  val: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: 4,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  txnCard: {
    marginBottom: spacing.xs + 2,
  },
  txnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  txnTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  txnMeta: {
    ...typography.caption,
    marginTop: 2,
  },
  txnAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
});
