import React, { useState } from 'react';
import {
  Modal,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';
import { useParent, formatParentDate } from '../context/ParentContext';
import ActiveChildBanner from '../components/ActiveChildBanner';
import ParentKpiCard from '../components/ParentKpiCard';

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

export default function ParentFeesScreen({ navigation }) {
  const { child, childFee, refreshActiveChild } = useParent();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const fee = childFee || child?.fees || {};
  const total = Number(fee.total ?? 0);
  const paid = Number(fee.paid ?? 0);
  const pending = Number(fee.pending ?? Math.max(0, total - paid));
  const breakdown = Array.isArray(fee.breakdown) ? fee.breakdown : [];
  const receipts = Array.isArray(fee.receipts) ? fee.receipts : [];

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshActiveChild();
    } finally {
      setRefreshing(false);
    }
  };

  const shareReceipt = async (r) => {
    const lines = [
      'OFFICIAL FEE RECEIPT',
      `Student: ${child?.name || '—'} (Roll: ${child?.roll || '—'})`,
      `Receipt No: ${r.receiptNumber || r.receiptNo || r.id || '—'}`,
      `Date: ${formatParentDate(r.paymentDate || r.date || r.createdAt)}`,
      `Amount Paid: ${formatCurrency(r.amount || r.paidAmount || 0)}`,
      `Mode: ${r.paymentMode || r.mode || 'Online'}`,
      `Reference / UTR: ${r.transactionId || r.utrNumber || r.referenceNumber || '—'}`,
      `Status: ${r.status || 'Confirmed'}`,
    ];
    try {
      await Share.share({ message: lines.join('\n') });
    } catch {
      // Ignore dismiss
    }
  };

  const statusTone = (status) => {
    const s = String(status || '').toLowerCase();
    if (s.includes('paid') || s.includes('confirm') || s.includes('clear') || s.includes('success')) {
      return { bg: colors.successLight, fg: colors.success };
    }
    if (s.includes('partial') || s.includes('pending') || s.includes('review')) {
      return { bg: colors.warningLight, fg: colors.warning };
    }
    return { bg: colors.dangerLight, fg: colors.danger };
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <ActiveChildBanner />

      <View style={styles.kpiGrid}>
        <View style={styles.kpiCell}>
          <ParentKpiCard title="Total Annual Fee" value={formatCurrency(total)} subtitle={fee.paymentPlan || 'Fee Structure'} icon="cash-outline" color={colors.primary} />
        </View>
        <View style={styles.kpiCell}>
          <ParentKpiCard title="Paid Till Date" value={formatCurrency(paid)} subtitle={`${receipts.length} receipts`} icon="checkmark-circle-outline" color={colors.success} />
        </View>
        <View style={styles.kpiCell}>
          <ParentKpiCard title="Pending Balance" value={formatCurrency(pending)} subtitle={fee.dueDate ? `Due ${formatParentDate(fee.dueDate)}` : 'Current dues'} icon="alert-circle-outline" color={pending > 0 ? colors.danger : colors.success} />
        </View>
        <View style={styles.kpiCell}>
          <ParentKpiCard title="Receipts" value={String(receipts.length)} subtitle="Tap below for receipt" icon="receipt-outline" color="#7C3AED" />
        </View>
      </View>

      {pending > 0 && (
        <TouchableOpacity
          style={styles.payBanner}
          onPress={() => navigation.navigate('ParentPayFee')}
          activeOpacity={0.85}
        >
          <View>
            <Text style={styles.payBannerTitle}>Pay Fee Online</Text>
            <Text style={styles.payBannerSub}>Instant UPI QR, Card/NetBanking, or Bank UTR submission</Text>
          </View>
          <View style={styles.payBannerIcon}>
            <Ionicons name="arrow-forward" size={20} color={colors.primary} />
          </View>
        </TouchableOpacity>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Fee Component Breakdown</Text>
        {breakdown.length === 0 ? (
          <Text style={styles.emptyText}>No itemized fee components available for this student.</Text>
        ) : (
          breakdown.map((item, idx) => {
            const itemTotal = Number(item.totalAmount ?? item.amount ?? 0);
            const itemPaid = Number(item.paidAmount ?? 0);
            const itemDue = Number(item.pendingAmount ?? item.balance ?? Math.max(0, itemTotal - itemPaid));
            const tone = statusTone(item.status || (itemDue === 0 ? 'Paid' : 'Pending'));
            return (
              <View key={item.id || idx} style={styles.componentCard}>
                <View style={styles.componentHeader}>
                  <Text style={styles.componentTitle}>{item.feeType || item.category || item.name || 'Fee Component'}</Text>
                  <View style={[styles.badge, { backgroundColor: tone.bg }]}>
                    <Text style={[styles.badgeText, { color: tone.fg }]}>
                      {item.status || (itemDue === 0 ? 'Paid' : 'Due')}
                    </Text>
                  </View>
                </View>
                <View style={styles.componentMetrics}>
                  <Text style={styles.metricText}>Total: {formatCurrency(itemTotal)}</Text>
                  <Text style={styles.metricText}>Paid: {formatCurrency(itemPaid)}</Text>
                  <Text style={[styles.metricText, { color: itemDue > 0 ? colors.danger : colors.success, fontWeight: '700' }]}>
                    Due: {formatCurrency(itemDue)}
                  </Text>
                </View>
                {!!item.dueDate && (
                  <Text style={styles.dueNote}>Due Date: {formatParentDate(item.dueDate)}</Text>
                )}
              </View>
            );
          })
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Payment History & Receipts</Text>
        {receipts.length === 0 ? (
          <Text style={styles.emptyText}>No fee payment receipts recorded yet.</Text>
        ) : (
          receipts.map((r, idx) => {
            const tone = statusTone(r.status || 'Paid');
            return (
              <TouchableOpacity
                key={r.id || r.receiptNumber || idx}
                style={styles.receiptRow}
                onPress={() => setSelectedReceipt(r)}
              >
                <View style={{ flex: 1, paddingRight: spacing.sm }}>
                  <Text style={styles.receiptTitle}>
                    {r.receiptNumber || r.receiptNo || `Receipt #${idx + 1}`}
                  </Text>
                  <Text style={styles.receiptSub}>
                    {formatParentDate(r.paymentDate || r.date || r.createdAt)} · {r.paymentMode || r.mode || 'Online'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={styles.receiptAmount}>{formatCurrency(r.amount || r.paidAmount || 0)}</Text>
                  <View style={[styles.badge, { backgroundColor: tone.bg }]}>
                    <Text style={[styles.badgeText, { color: tone.fg }]}>{r.status || 'Confirmed'}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      <Modal visible={!!selectedReceipt} transparent animationType="slide" onRequestClose={() => setSelectedReceipt(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Official Fee Receipt</Text>
              <TouchableOpacity onPress={() => setSelectedReceipt(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            {selectedReceipt && (
              <View style={{ gap: spacing.xs + 2, paddingBottom: spacing.md }}>
                <Text style={styles.modalLine}>Receipt No: {selectedReceipt.receiptNumber || selectedReceipt.receiptNo || '—'}</Text>
                <Text style={styles.modalLine}>Student: {child?.name || '—'}</Text>
                <Text style={styles.modalLine}>Date: {formatParentDate(selectedReceipt.paymentDate || selectedReceipt.date || selectedReceipt.createdAt)}</Text>
                <Text style={styles.modalLine}>Amount: {formatCurrency(selectedReceipt.amount || selectedReceipt.paidAmount || 0)}</Text>
                <Text style={styles.modalLine}>Payment Mode: {selectedReceipt.paymentMode || selectedReceipt.mode || 'Online'}</Text>
                <Text style={styles.modalLine}>Ref / UTR: {selectedReceipt.transactionId || selectedReceipt.utrNumber || '—'}</Text>
                <Text style={styles.modalLine}>Status: {selectedReceipt.status || 'Confirmed'}</Text>
                <TouchableOpacity style={styles.shareBtn} onPress={() => shareReceipt(selectedReceipt)}>
                  <Ionicons name="share-outline" size={18} color={colors.white} />
                  <Text style={styles.shareBtnText}>Share / Print Receipt</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: spacing.xs },
  kpiCell: { width: '48.5%' },
  payBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.md,
  },
  payBannerTitle: { fontSize: 16, fontWeight: '700', color: colors.white },
  payBannerSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2, maxWidth: '88%' },
  payBannerIcon: { width: 38, height: 38, borderRadius: borderRadius.full, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  emptyText: { ...typography.body, color: colors.textMuted, paddingVertical: spacing.sm },
  componentCard: { paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  componentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  componentTitle: { fontSize: 14, fontWeight: '600', color: colors.text, flex: 1, paddingRight: spacing.sm },
  componentMetrics: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.xs },
  metricText: { fontSize: 12, color: colors.textSecondary },
  dueNote: { fontSize: 11, color: colors.textMuted, marginTop: 4 },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: borderRadius.full },
  badgeText: { fontSize: 11, fontWeight: '700' },
  receiptRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  receiptTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  receiptSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  receiptAmount: { fontSize: 14, fontWeight: '700', color: colors.text },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { ...typography.subtitle, color: colors.text },
  modalLine: { fontSize: 14, color: colors.text },
  shareBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.sm + 4, marginTop: spacing.md },
  shareBtnText: { fontSize: 14, fontWeight: '700', color: colors.white },
});
