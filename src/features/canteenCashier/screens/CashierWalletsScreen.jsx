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
import cashierApi from '../services/cashierApi';
import {
  badgeVariantForStatus,
  formatCurrencyInr,
  formatDateTimeShort,
  readVal,
} from '../utils/cashierHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

const TOPUP_FILTERS = ['Pending', 'Approved', 'Rejected', 'ALL'];

export default function CashierWalletsScreen() {
  const [tab, setTab] = useState('topups'); // 'topups' | 'wallets'
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [search, setSearch] = useState('');
  const [topUps, setTopUps] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const [reviewTarget, setReviewTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);

  const [ledgerTarget, setLedgerTarget] = useState(null);
  const [ledgerItems, setLedgerItems] = useState([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);

  const loadData = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        const topUpParams = { search };
        if (statusFilter !== 'ALL') topUpParams.status = statusFilter;
        const [tRes, wRes] = await Promise.allSettled([
          cashierApi.getTopUpRequests(topUpParams),
          cashierApi.getAllWallets({ search }),
        ]);
        if (tRes.status === 'fulfilled') setTopUps(tRes.value || []);
        if (wRes.status === 'fulfilled') setWallets(wRes.value || []);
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
    const id = reviewTarget.id ?? reviewTarget.topUpRequestId;
    try {
      setBusy(true);
      await cashierApi.reviewTopUpRequest(id, {
        approve,
        reason: rejectReason,
      });
      setReviewTarget(null);
      setRejectReason('');
      await loadData(false);
      Alert.alert(
        'Updated',
        approve ? 'Top-up approved and wallet credited!' : 'Top-up request rejected.'
      );
    } catch (err) {
      Alert.alert('Review Failed', err?.message || 'Unable to process top-up review.');
    } finally {
      setBusy(false);
    }
  };

  const handleApproveDirect = (req) => {
    Alert.alert(
      'Approve Wallet Top-Up?',
      `Credit ${formatCurrencyInr(req.amount)} to ${readVal(req, 'userName', 'studentName', 'customerName')}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          onPress: async () => {
            const id = req.id ?? req.topUpRequestId;
            try {
              setBusy(true);
              await cashierApi.reviewTopUpRequest(id, { approve: true });
              await loadData(false);
              Alert.alert('Approved', 'Wallet credited successfully.');
            } catch (err) {
              Alert.alert('Approve Failed', err?.message || 'Unable to approve request.');
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const openLedger = async (wallet) => {
    const id = wallet.walletId ?? wallet.id;
    setLedgerTarget(wallet);
    setLedgerItems([]);
    try {
      setLedgerLoading(true);
      const txns = await cashierApi.getWalletTransactions(id);
      setLedgerItems(txns || []);
    } catch {
      setLedgerItems([]);
    } finally {
      setLedgerLoading(false);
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
      {/* Mode Switcher */}
      <View style={styles.chipWrap}>
        <TouchableOpacity
          style={[styles.modeBtn, tab === 'topups' && styles.modeBtnActive]}
          onPress={() => setTab('topups')}
        >
          <Text style={[styles.modeText, tab === 'topups' && styles.modeTextActive]}>
            Top-Up Requests ({topUps.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeBtn, tab === 'wallets' && styles.modeBtnActive]}
          onPress={() => setTab('wallets')}
        >
          <Text style={[styles.modeText, tab === 'wallets' && styles.modeTextActive]}>
            Campus Wallets ({wallets.length})
          </Text>
        </TouchableOpacity>
      </View>

      <Card style={styles.filterCard}>
        <Input
          icon="search-outline"
          placeholder={
            tab === 'topups'
              ? 'Search student, staff or UTR reference...'
              : 'Search wallet holder...'
          }
          value={search}
          onChangeText={setSearch}
        />
        {tab === 'topups' ? (
          <View style={styles.chipWrap}>
            {TOPUP_FILTERS.map((st) => (
              <TouchableOpacity
                key={st}
                style={[styles.chip, statusFilter === st && styles.chipActive]}
                onPress={() => setStatusFilter(st)}
              >
                <Text
                  style={[styles.chipText, statusFilter === st && styles.chipTextActive]}
                >
                  {st}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <Text style={styles.noteText}>
            Cashier mode: tap any wallet to inspect its transaction ledger. Manual balance
            adjustments are restricted to the Canteen Manager.
          </Text>
        )}
      </Card>

      {tab === 'topups' ? (
        topUps.length === 0 ? (
          <Card style={styles.card}>
            <Text style={styles.emptyText}>
              No {statusFilter === 'ALL' ? '' : `${statusFilter.toLowerCase()} `}top-up
              requests found.
            </Text>
          </Card>
        ) : (
          topUps.map((req, idx) => {
            const isPending = String(req.status || '').toLowerCase() === 'pending';
            return (
              <Card key={req.id ?? req.topUpRequestId ?? idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={styles.title}>
                      {readVal(req, 'userName', 'studentName', 'customerName')}
                    </Text>
                    <Text style={styles.subText}>
                      {readVal(req, 'paymentMethod', 'mode')} • UTR:{' '}
                      {readVal(req, 'utrNumber', 'referenceNumber', 'transactionId')}
                    </Text>
                    <Text style={styles.subText}>
                      {formatDateTimeShort(req.createdAt || req.requestedAt)}
                    </Text>
                  </View>
                  <View style={styles.rightCol}>
                    <Text style={styles.amount}>{formatCurrencyInr(req.amount)}</Text>
                    <Badge
                      text={readVal(req, 'status')}
                      variant={badgeVariantForStatus(req.status)}
                    />
                  </View>
                </View>

                {isPending ? (
                  <View style={styles.btnRow}>
                    <Button
                      title="Reject"
                      size="sm"
                      variant="danger"
                      disabled={busy}
                      onPress={() => {
                        setReviewTarget(req);
                        setRejectReason('');
                      }}
                      style={styles.flexOne}
                    />
                    <Button
                      title="Approve Credit"
                      size="sm"
                      disabled={busy}
                      onPress={() => handleApproveDirect(req)}
                      style={styles.flexOne}
                    />
                  </View>
                ) : null}
              </Card>
            );
          })
        )
      ) : wallets.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No campus wallets matched your search.</Text>
        </Card>
      ) : (
        wallets.map((w, idx) => (
          <TouchableOpacity
            key={w.walletId ?? w.id ?? idx}
            activeOpacity={0.85}
            onPress={() => openLedger(w)}
          >
            <Card style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>
                    {readVal(w, 'userName', 'holderName', 'studentName', 'fullName')}
                  </Text>
                  <Text style={styles.subText}>
                    {readVal(w, 'userRole', 'role')} • ID: {readVal(w, 'userId', 'rollNo')}
                  </Text>
                </View>
                <View style={styles.rightCol}>
                  <Text style={styles.amount}>
                    {formatCurrencyInr(w.balance ?? w.currentBalance ?? 0)}
                  </Text>
                  <Badge
                    text={w.isFrozen ? 'Frozen' : w.status || 'Active'}
                    variant={badgeVariantForStatus(w.isFrozen ? 'Frozen' : w.status || 'Active')}
                  />
                </View>
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}

      {/* Reject Reason Modal */}
      <Modal
        visible={Boolean(reviewTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>Reject Top-Up Request</Text>
              <Text style={styles.subText}>
                {readVal(reviewTarget, 'userName', 'studentName')} •{' '}
                {formatCurrencyInr(reviewTarget?.amount)}
              </Text>
              <Input
                label="Rejection Reason *"
                placeholder="Invalid UTR / Payment not received"
                value={rejectReason}
                onChangeText={setRejectReason}
                multiline
              />
              <View style={styles.btnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setReviewTarget(null)}
                  style={styles.flexOne}
                />
                <Button
                  title={busy ? 'Rejecting...' : 'Confirm Reject'}
                  variant="danger"
                  disabled={busy}
                  onPress={() => handleReviewTopUp(false)}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Read-only Wallet Ledger Modal */}
      <Modal
        visible={Boolean(ledgerTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setLedgerTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                Ledger: {readVal(ledgerTarget, 'userName', 'holderName', 'fullName')}
              </Text>
              <TouchableOpacity onPress={() => setLedgerTarget(null)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.amount}>
              Balance: {formatCurrencyInr(ledgerTarget?.balance ?? ledgerTarget?.currentBalance ?? 0)}
            </Text>

            <ScrollView style={styles.ledgerScroll}>
              {ledgerLoading ? (
                <Text style={styles.subText}>Loading transactions...</Text>
              ) : ledgerItems.length === 0 ? (
                <Text style={styles.emptyText}>No wallet transactions recorded yet.</Text>
              ) : (
                ledgerItems.map((tx, idx) => {
                  const type = String(tx.transactionType || tx.type || '').toLowerCase();
                  const isCredit = type.includes('credit') || type.includes('topup') || type.includes('refund');
                  return (
                    <View key={tx.id ?? idx} style={styles.ledgerRow}>
                      <View style={styles.flexOne}>
                        <Text style={styles.title}>
                          {readVal(tx, 'description', 'remarks', 'transactionType')}
                        </Text>
                        <Text style={styles.subText}>
                          {formatDateTimeShort(tx.createdAt || tx.timestamp)}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.txAmt,
                          { color: isCredit ? colors.success : colors.danger },
                        ]}
                      >
                        {isCredit ? '+' : '-'}
                        {formatCurrencyInr(tx.amount)}
                      </Text>
                    </View>
                  );
                })
              )}
            </ScrollView>

            <Button
              title="Close"
              variant="outline"
              onPress={() => setLedgerTarget(null)}
            />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  flexOne: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rightCol: { alignItems: 'flex-end', gap: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeBtn: {
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: borderRadius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  modeText: { fontSize: 12.5, fontWeight: '700', color: colors.textSecondary },
  modeTextActive: { color: colors.white },
  filterCard: { padding: 14, gap: 10 },
  card: { padding: 14, gap: 8 },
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
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  noteText: { ...typography.caption, color: colors.secondary },
  amount: { fontSize: 16, fontWeight: '800', color: colors.primary },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textMuted },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    maxHeight: '85%',
    gap: 10,
    ...shadows.large,
  },
  modalTitle: { ...typography.title, color: colors.text, flex: 1 },
  ledgerScroll: { maxHeight: 340 },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  txAmt: { fontSize: 14, fontWeight: '800' },
});
