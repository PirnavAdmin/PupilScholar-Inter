import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import canteenManagerApi from '../services/canteenManagerApi';
import {
  badgeVariantForStatus,
  formatCurrencyInr,
  formatDateTimeShort,
  readVal,
} from '../utils/canteenManagerHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

export default function CanteenMgrWalletsScreen() {
  const [tab, setTab] = useState('topups'); // 'topups' | 'wallets'
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [search, setSearch] = useState('');
  const [topUps, setTopUps] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Review Top-Up Modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);

  // Manual Balance Adjust Modal (Canteen Manager only)
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustType, setAdjustType] = useState('Credit');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  // Ledger Inspect Modal
  const [ledgerTarget, setLedgerTarget] = useState(null);
  const [ledgerItems, setLedgerItems] = useState([]);

  const loadData = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        const [tRes, wRes] = await Promise.allSettled([
          canteenManagerApi.getTopUpRequests({ status: statusFilter, search }),
          canteenManagerApi.getAllWallets({ search }),
        ]);
        if (tRes.status === 'fulfilled') setTopUps(tRes.value);
        if (wRes.status === 'fulfilled') setWallets(wRes.value);
      } finally {
        setRefreshing(false);
      }
    },
    [statusFilter, search]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleReviewTopUp = async (approve) => {
    if (!reviewTarget) return;
    if (!approve && !rejectReason.trim()) {
      Alert.alert('Reason Required', 'Please provide a rejection reason.');
      return;
    }
    try {
      setBusy(true);
      await canteenManagerApi.reviewTopUpRequest(reviewTarget.id ?? reviewTarget.topUpRequestId, {
        approve,
        reason: rejectReason,
      });
      setReviewTarget(null);
      setRejectReason('');
      await loadData(false);
      Alert.alert('Updated', approve ? 'Wallet credited!' : 'Top-up request rejected.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to process review.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdjustBalance = async () => {
    const amt = Number(adjustAmount || 0);
    if (!adjustTarget || amt <= 0 || !adjustReason.trim()) {
      Alert.alert('Invalid Entry', 'Enter a positive amount and reason.');
      return;
    }
    try {
      setBusy(true);
      await canteenManagerApi.adjustWalletBalance(adjustTarget.id ?? adjustTarget.walletId ?? 0, {
        userId: adjustTarget.userId,
        adjustmentType: adjustType,
        amount: amt,
        reason: adjustReason.trim(),
      });
      setAdjustTarget(null);
      setAdjustAmount('');
      setAdjustReason('');
      await loadData(false);
      Alert.alert('Adjusted', `Wallet balance updated (${adjustType} ${formatCurrencyInr(amt)}).`);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to adjust balance.');
    } finally {
      setBusy(false);
    }
  };

  const openLedger = async (wallet) => {
    setLedgerTarget(wallet);
    setLedgerItems([]);
    try {
      const rows = await canteenManagerApi.getWalletTransactions(wallet.id ?? wallet.walletId);
      setLedgerItems(rows);
    } catch {
      setLedgerItems([]);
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
      <View style={styles.chipWrap}>
        {[
          { key: 'topups', label: `Top-Up Requests (${topUps.length})` },
          { key: 'wallets', label: `Campus Wallets (${wallets.length})` },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tabPill, tab === t.key && styles.tabPillActive]}
            onPress={() => setTab(t.key)}
          >
            <Text style={[styles.tabPillText, tab === t.key && styles.tabPillTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Input
        placeholder="Search user name, email, UTR..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      {tab === 'topups' ? (
        <>
          <View style={styles.chipWrap}>
            {['Pending', 'Approved', 'Rejected', 'ALL'].map((st) => (
              <TouchableOpacity
                key={st}
                style={[styles.chip, statusFilter === st && styles.chipActive]}
                onPress={() => setStatusFilter(st)}
              >
                <Text style={[styles.chipText, statusFilter === st && styles.chipTextActive]}>
                  {st}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {topUps.length === 0 ? (
            <Card style={styles.card}>
              <Text style={styles.emptyText}>No top-up requests found.</Text>
            </Card>
          ) : (
            topUps.map((req, idx) => {
              const isPending = String(req.status || 'Pending').toLowerCase() === 'pending';
              return (
                <Card key={req.id ?? req.topUpRequestId ?? idx} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flexOne}>
                      <Text style={styles.title}>
                        {readVal(req, 'userName', 'customerName')} • {formatCurrencyInr(req.amount)}
                      </Text>
                      <Text style={styles.subText}>
                        UTR: {readVal(req, 'utrNumber')} • {readVal(req, 'paymentMode')}
                      </Text>
                      <Text style={styles.subText}>
                        {formatDateTimeShort(req.createdAt || req.requestedAt)}
                      </Text>
                    </View>
                    <Badge
                      text={req.status || 'Pending'}
                      variant={badgeVariantForStatus(req.status || 'Pending')}
                    />
                  </View>
                  {isPending ? (
                    <Button
                      title="Review Top-Up"
                      size="sm"
                      onPress={() => {
                        setReviewTarget(req);
                        setRejectReason('');
                      }}
                    />
                  ) : null}
                </Card>
              );
            })
          )}
        </>
      ) : wallets.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No wallet accounts found.</Text>
        </Card>
      ) : (
        wallets.map((w, idx) => (
          <Card key={w.id ?? w.walletId ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(w, 'userName', 'fullName', 'email')}</Text>
                <Text style={styles.subText}>
                  {readVal(w, 'userRole', 'role')} • {readVal(w, 'email', 'identifier')}
                </Text>
              </View>
              <Text style={styles.balText}>{formatCurrencyInr(w.balance ?? 0)}</Text>
            </View>
            <View style={styles.btnRow}>
              <Button
                title="View Ledger"
                size="sm"
                variant="outline"
                onPress={() => openLedger(w)}
                style={styles.flexOne}
              />
              <Button
                title="Adjust Balance"
                size="sm"
                onPress={() => setAdjustTarget(w)}
                style={styles.flexOne}
              />
            </View>
          </Card>
        ))
      )}

      {/* Review Top-Up Modal */}
      <Modal
        visible={Boolean(reviewTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Review Top-Up ({formatCurrencyInr(reviewTarget?.amount)})</Text>
            <Text style={styles.subText}>
              User: {reviewTarget?.userName} • UTR: {reviewTarget?.utrNumber}
            </Text>
            <Input
              label="Rejection Reason (Required if rejecting)"
              placeholder="e.g. UTR mismatch"
              value={rejectReason}
              onChangeText={setRejectReason}
            />
            <View style={styles.btnRow}>
              <Button
                title="Reject"
                variant="danger"
                onPress={() => handleReviewTopUp(false)}
                disabled={busy}
                style={styles.flexOne}
              />
              <Button
                title="Approve & Credit"
                onPress={() => handleReviewTopUp(true)}
                disabled={busy}
                style={styles.flexOne}
              />
            </View>
            <Button title="Close" variant="outline" onPress={() => setReviewTarget(null)} />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Adjust Balance Modal */}
      <Modal
        visible={Boolean(adjustTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setAdjustTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Adjust Wallet ({adjustTarget?.userName})</Text>
            <View style={styles.chipWrap}>
              {['Credit', 'Debit'].map((tp) => (
                <TouchableOpacity
                  key={tp}
                  style={[styles.chip, adjustType === tp && styles.chipActive]}
                  onPress={() => setAdjustType(tp)}
                >
                  <Text style={[styles.chipText, adjustType === tp && styles.chipTextActive]}>
                    {tp}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Input
              label="Amount (INR) *"
              keyboardType="numeric"
              value={adjustAmount}
              onChangeText={setAdjustAmount}
            />
            <Input
              label="Audit Reason *"
              placeholder="Adjustment justification"
              value={adjustReason}
              onChangeText={setAdjustReason}
            />
            <View style={styles.btnRow}>
              <Button title="Cancel" variant="outline" onPress={() => setAdjustTarget(null)} style={styles.flexOne} />
              <Button title={busy ? 'Applying...' : 'Apply'} onPress={handleAdjustBalance} disabled={busy} style={styles.flexOne} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Ledger Modal */}
      <Modal
        visible={Boolean(ledgerTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setLedgerTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalScroll}>
              <View style={styles.rowBetween}>
                <Text style={styles.modalTitle}>Ledger • {ledgerTarget?.userName}</Text>
                <TouchableOpacity onPress={() => setLedgerTarget(null)}>
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              {ledgerItems.length === 0 ? (
                <Text style={styles.emptyText}>No wallet transactions recorded.</Text>
              ) : (
                ledgerItems.map((tx, idx) => (
                  <View key={tx.id ?? idx} style={styles.ledgerRow}>
                    <View style={styles.flexOne}>
                      <Text style={styles.title}>{tx.description || tx.category || 'Entry'}</Text>
                      <Text style={styles.subText}>{formatDateTimeShort(tx.createdAt)}</Text>
                    </View>
                    <Text style={styles.balText}>{formatCurrencyInr(tx.amount)}</Text>
                  </View>
                ))
              )}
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
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabPillText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  tabPillTextActive: { color: colors.white },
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
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  balText: { fontSize: 15, fontWeight: '800', color: colors.primary },
  btnRow: { flexDirection: 'row', gap: 8 },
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
    gap: spacing.sm,
    maxHeight: '85%',
    ...shadows.large,
  },
  modalScroll: { gap: 8 },
  modalTitle: { ...typography.title, color: colors.text },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
