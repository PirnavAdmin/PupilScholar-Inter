import React, { useCallback, useMemo, useState } from 'react';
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
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useCanteenManager } from '../context/CanteenManagerContext';
import canteenManagerApi from '../services/canteenManagerApi';
import {
  ORDER_FILTERS,
  ORDER_STATUS_FLOW,
  badgeVariantForStatus,
  formatCurrencyInr,
  formatDateTimeShort,
  readVal,
} from '../utils/canteenManagerHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

function nextOrderStatus(current) {
  const idx = ORDER_STATUS_FLOW.findIndex(
    (s) => s.toLowerCase() === String(current || '').toLowerCase()
  );
  if (idx >= 0 && idx < ORDER_STATUS_FLOW.length - 1) {
    return ORDER_STATUS_FLOW[idx + 1];
  }
  return null;
}

export default function CanteenMgrOrdersScreen() {
  const { selectedOutletId, refreshOutlets } = useCanteenManager();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [busy, setBusy] = useState(false);

  const loadOrders = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const list = await canteenManagerApi.getOrders();
      setOrders(list);
      refreshOutlets();
    } finally {
      setRefreshing(false);
    }
  }, [refreshOutlets]);

  useFocusEffect(
    useCallback(() => {
      loadOrders(false);
    }, [loadOrders])
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (
          selectedOutletId !== 'ALL' &&
          String(o.outletId ?? o.canteenId ?? '') !== String(selectedOutletId)
        ) {
          return false;
        }
        if (
          statusFilter !== 'ALL' &&
          String(o.status || '').toLowerCase() !== statusFilter.toLowerCase()
        ) {
          return false;
        }
        if (q) {
          const hay = `${o.token || ''} ${o.customerName || ''} ${o.id || ''} ${o.outletName || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const tA = new Date(a.orderDate || a.createdAt || 0).getTime() || 0;
        const tB = new Date(b.orderDate || b.createdAt || 0).getTime() || 0;
        return tB - tA;
      });
  }, [orders, selectedOutletId, statusFilter, search]);

  const handleAdvanceStatus = async (ord, targetStatus) => {
    try {
      setBusy(true);
      await canteenManagerApi.updateOrderStatus(ord.id, targetStatus);
      await loadOrders(false);
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Unable to update order status.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || !cancelReason.trim()) {
      Alert.alert('Reason Required', 'Please enter a cancellation reason.');
      return;
    }
    try {
      setBusy(true);
      await canteenManagerApi.cancelOrder(cancelTarget.id, cancelReason.trim());
      setCancelTarget(null);
      setCancelReason('');
      await loadOrders(false);
      Alert.alert('Cancelled', 'Order cancelled.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to cancel order.');
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = (ord) => {
    Alert.alert(
      'Process Refund',
      `Refund ${formatCurrencyInr(ord.totalAmount)} for Token ${ord.token || ord.id}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Refund',
          style: 'destructive',
          onPress: async () => {
            try {
              await canteenManagerApi.refundOrder(ord.id);
              await loadOrders(false);
              Alert.alert('Refunded', 'Order marked refunded.');
            } catch (err) {
              Alert.alert('Refund Failed', err?.message || 'Unable to refund order.');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadOrders(true)}
          colors={[colors.primary]}
        />
      }
    >
      <Input
        placeholder="Search token, customer, outlet..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      <View style={styles.chipWrap}>
        {ORDER_FILTERS.map((st) => (
          <TouchableOpacity
            key={st}
            style={[styles.chip, statusFilter === st && styles.chipActive]}
            onPress={() => setStatusFilter(st)}
          >
            <Text style={[styles.chipText, statusFilter === st && styles.chipTextActive]}>
              {st === 'ALL' ? `All (${orders.length})` : st}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No matching canteen orders found.</Text>
        </Card>
      ) : (
        filtered.map((ord, idx) => {
          const nextSt = nextOrderStatus(ord.status);
          const lowerSt = String(ord.status || '').toLowerCase();
          const canCancel = ['placed', 'accepted', 'preparing'].includes(lowerSt);
          const canRefund = lowerSt === 'cancelled' && String(ord.paymentStatus || '').toLowerCase() === 'paid';
          const itemsList = Array.isArray(ord.items) ? ord.items : ord.orderItems || [];

          return (
            <Card key={ord.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>
                    Token {readVal(ord, 'token', 'tokenNumber', 'id')} •{' '}
                    {readVal(ord, 'customerName')}
                  </Text>
                  <Text style={styles.subText}>
                    {readVal(ord, 'outletName')} • {formatDateTimeShort(ord.orderDate || ord.createdAt)}
                  </Text>
                  <Text style={styles.subText}>
                    {readVal(ord, 'paymentMethod')} ({readVal(ord, 'paymentStatus')}) •{' '}
                    {readVal(ord, 'orderType')}
                  </Text>
                </View>
                <Badge text={ord.status || 'Placed'} variant={badgeVariantForStatus(ord.status)} />
              </View>

              {itemsList.length > 0 ? (
                <View style={styles.itemsBox}>
                  {itemsList.map((it, i) => (
                    <Text key={it.id ?? i} style={styles.itemLine}>
                      • {it.quantity || 1}x {it.name || it.itemName || it.menuItemName}
                    </Text>
                  ))}
                </View>
              ) : null}

              <View style={styles.footerRow}>
                <Text style={styles.totalText}>{formatCurrencyInr(ord.totalAmount ?? ord.amount)}</Text>
                <View style={styles.actionRow}>
                  {nextSt ? (
                    <Button
                      title={`Mark ${nextSt}`}
                      size="sm"
                      onPress={() => handleAdvanceStatus(ord, nextSt)}
                      disabled={busy}
                    />
                  ) : null}
                  {canCancel ? (
                    <Button
                      title="Cancel"
                      size="sm"
                      variant="danger"
                      onPress={() => {
                        setCancelTarget(ord);
                        setCancelReason('');
                      }}
                      disabled={busy}
                    />
                  ) : null}
                  {canRefund ? (
                    <Button
                      title="Refund"
                      size="sm"
                      variant="outline"
                      onPress={() => handleRefund(ord)}
                      disabled={busy}
                    />
                  ) : null}
                </View>
              </View>
            </Card>
          );
        })
      )}

      {/* Cancel Order Modal */}
      <Modal
        visible={Boolean(cancelTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Cancel Order {cancelTarget?.token}</Text>
            <Input
              label="Cancellation Reason *"
              placeholder="e.g. Item out of stock"
              value={cancelReason}
              onChangeText={setCancelReason}
            />
            <View style={styles.btnRow}>
              <Button
                title="Close"
                variant="outline"
                onPress={() => setCancelTarget(null)}
                style={styles.flexOne}
              />
              <Button
                title={busy ? 'Cancelling...' : 'Confirm Cancel'}
                variant="danger"
                onPress={handleConfirmCancel}
                disabled={busy}
                style={styles.flexOne}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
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
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  itemsBox: {
    paddingVertical: 6,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  itemLine: { ...typography.body, fontSize: 13 },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  totalText: { fontSize: 15, fontWeight: '800', color: colors.primary },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
    ...shadows.large,
  },
  modalTitle: { ...typography.title, color: colors.text },
});
