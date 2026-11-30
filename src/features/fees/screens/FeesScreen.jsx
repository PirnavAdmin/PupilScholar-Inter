import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function FeesScreen() {
  const receipts = [
    { id: 'REC-2026-001', title: 'Tuition Fee - Term I', amount: '₹ 25,000', status: 'Paid', date: '15 Jul 2026' },
    { id: 'REC-2026-002', title: 'Tuition Fee - Term II', amount: '₹ 25,000', status: 'Paid', date: '10 Oct 2026' },
    { id: 'REC-2026-003', title: 'Science & Computer Lab Fee', amount: '₹ 8,000', status: 'Paid', date: '15 Jul 2026' },
    { id: 'REC-2026-004', title: 'Board Exam Fee & Hall Ticket', amount: '₹ 2,500', status: 'Paid', date: '20 Nov 2026' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.summaryCard} padding={spacing.lg}>
        <Text style={styles.summaryLabel}>Total Academic Fee (2026-27)</Text>
        <Text style={styles.amountText}>₹ 60,500</Text>

        <View style={styles.divider} />

        <View style={styles.statusRow}>
          <View>
            <Text style={styles.miniLabel}>Total Paid</Text>
            <Text style={styles.paidValue}>₹ 60,500</Text>
          </View>
          <View>
            <Text style={styles.miniLabel}>Outstanding Balance</Text>
            <Text style={styles.dueValue}>₹ 0.00</Text>
          </View>
          <Badge text="Fully Cleared" variant="success" />
        </View>
      </Card>

      <Text style={styles.sectionTitle}>Payment Receipts</Text>
      {receipts.map((item) => (
        <Card key={item.id} style={styles.receiptCard} padding={spacing.md}>
          <View style={styles.receiptRow}>
            <View style={styles.receiptInfo}>
              <Text style={styles.receiptTitle}>{item.title}</Text>
              <Text style={styles.receiptMeta}>
                {item.id} • {item.date}
              </Text>
            </View>
            <View style={styles.receiptRight}>
              <Text style={styles.receiptAmount}>{item.amount}</Text>
              <Badge text={item.status} variant="success" />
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
    backgroundColor: colors.card,
    marginBottom: spacing.md,
  },
  summaryLabel: {
    ...typography.subtitle,
  },
  amountText: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.primary,
    marginVertical: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniLabel: {
    ...typography.caption,
  },
  paidValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.success, // #28a745
    marginTop: 2,
  },
  dueValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  receiptCard: {
    marginBottom: spacing.xs + 2,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  receiptInfo: {
    flex: 1,
  },
  receiptTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  receiptMeta: {
    ...typography.caption,
    marginTop: 2,
  },
  receiptRight: {
    alignItems: 'flex-end',
  },
  receiptAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
});
