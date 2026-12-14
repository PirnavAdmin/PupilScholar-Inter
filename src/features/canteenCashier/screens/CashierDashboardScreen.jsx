import React, { useCallback, useMemo, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import { useCashier } from '../context/CashierContext';
import cashierApi, { asArray } from '../services/cashierApi';
import {
  ACTIVE_QUEUE_SET,
  badgeVariantForStatus,
  computePaymentBreakdown,
  formatCurrencyInr,
  getCustomerDisplayName,
  getOrderItemsCount,
  isSameIstDate,
  readVal,
} from '../utils/cashierHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

const QUICK_HR_LINKS = [
  { label: 'My Attendance', icon: 'finger-print-outline', route: 'CashierAttendance', color: '#0F766E' },
  { label: 'Staff Leave', icon: 'calendar-outline', route: 'CashierLeave', color: '#D97706' },
  { label: 'Reimbursements', icon: 'cash-outline', route: 'CashierReimbursements', color: '#7C3AED' },
  { label: 'Holidays', icon: 'sunny-outline', route: 'CashierHolidays', color: '#0284C7' },
];

export default function CashierDashboardScreen({ navigation }) {
  const {
    assignedOutlet,
    assignedOutletId,
    outletLoading,
    outletError,
    refreshAssignedOutlet,
    setOrderCounts,
  } = useCashier();

  const [summary, setSummary] = useState({});
  const [liveOrders, setLiveOrders] = useState([]);
  const [outletOrders, setOutletOrders] = useState([]);
  const [topSelling, setTopSelling] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [actionOrderId, setActionOrderId] = useState(null);

  const loadDashboard = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      setError('');
      try {
        let outletId = assignedOutletId;
        if (!outletId) {
          const resolved = await refreshAssignedOutlet();
          outletId = resolved?.outletId ? String(resolved.outletId) : null;
        }
        if (!outletId) return;

        const [sumRes, liveRes, topRes, ordRes, fbRes] = await Promise.allSettled([
          cashierApi.getDashboardSummary(outletId),
          cashierApi.getLiveOrders(outletId),
          cashierApi.getTopSelling(outletId),
          cashierApi.getOrders({ outletId }),
          cashierApi.getOutletFeedback(outletId),
        ]);

        if (sumRes.status === 'fulfilled') setSummary(sumRes.value.data || {});
        if (liveRes.status === 'fulfilled') setLiveOrders(asArray(liveRes.value.data));
        if (topRes.status === 'fulfilled') setTopSelling(asArray(topRes.value.data));

        if (ordRes.status === 'fulfilled') {
          const scoped = (ordRes.value || []).filter(
            (o) => !o.outletId || String(o.outletId) === String(outletId)
          );
          setOutletOrders(scoped);

          const activeCount = scoped.filter((o) =>
            ACTIVE_QUEUE_SET.has(String(o.status || '').trim().toLowerCase())
          ).length;
          const placedCount = scoped.filter(
            (o) => String(o.status || '').trim().toLowerCase() === 'placed'
          ).length;
          setOrderCounts({ active: activeCount, placed: placedCount });
        }

        if (fbRes.status === 'fulfilled') setFeedback(fbRes.value || []);

        if ([sumRes, ordRes].every((r) => r.status === 'rejected')) {
          setError(sumRes.reason?.message || 'Unable to connect to Canteen server.');
        }
      } finally {
        setRefreshing(false);
      }
    },
    [assignedOutletId, refreshAssignedOutlet, setOrderCounts]
  );

  useFocusEffect(
    useCallback(() => {
      loadDashboard(false);
    }, [loadDashboard])
  );

  const todayOrders = useMemo(() => {
    const filtered = outletOrders.filter((o) =>
      isSameIstDate(o.orderDate || o.createdAt || o.timestamp)
    );
    return filtered;
  }, [outletOrders]);

  const paymentBreakdown = useMemo(
    () => computePaymentBreakdown(todayOrders),
    [todayOrders]
  );

  const activeQueue = useMemo(() => {
    const source = liveOrders.length > 0 ? liveOrders : outletOrders;
    return source
      .filter((o) => ACTIVE_QUEUE_SET.has(String(o.status || '').trim().toLowerCase()))
      .sort((a, b) => new Date(a.createdAt || a.orderDate || 0) - new Date(b.createdAt || b.orderDate || 0));
  }, [liveOrders, outletOrders]);

  const placedQueue = useMemo(
    () =>
      activeQueue.filter(
        (o) => String(o.status || '').trim().toLowerCase() === 'placed'
      ),
    [activeQueue]
  );

  const currentIncomingOrder = placedQueue[0] || null;

  const todaySalesValue =
    summary?.todaySales ?? summary?.totalRevenue ?? paymentBreakdown.totalSales;
  const totalOrdersValue =
    summary?.todayOrders ?? summary?.totalOrders ?? todayOrders.length;
  const completedCount = todayOrders.filter(
    (o) => String(o.status || '').trim().toLowerCase() === 'completed'
  ).length;

  const handleAcceptOrder = async (order) => {
    const id = order?.id ?? order?.orderId;
    if (!id) return;
    try {
      setActionOrderId(String(id));
      await cashierApi.updateOrderStatus(id, 'Accepted');
      await loadDashboard(false);
    } catch (err) {
      Alert.alert('Action Failed', err?.message || 'Could not accept order.');
    } finally {
      setActionOrderId(null);
    }
  };

  const handleRejectOrder = (order) => {
    const id = order?.id ?? order?.orderId;
    if (!id) return;
    Alert.alert(
      'Reject Incoming Order?',
      `Cancel token ${order.token || `#${id}`}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject Order',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionOrderId(String(id));
              await cashierApi.cancelOrder(id, 'Rejected by cashier');
              await loadDashboard(false);
            } catch (err) {
              Alert.alert('Reject Failed', err?.message || 'Unable to reject order.');
            } finally {
              setActionOrderId(null);
            }
          },
        },
      ]
    );
  };

  const handleConfirmPickup = async (order) => {
    const id = order?.id ?? order?.orderId;
    if (!id) return;
    try {
      setActionOrderId(String(id));
      await cashierApi.updateOrderStatus(id, 'Completed');
      await loadDashboard(false);
    } catch (err) {
      Alert.alert('Pickup Failed', err?.message || 'Unable to mark order completed.');
    } finally {
      setActionOrderId(null);
    }
  };

  if (!outletLoading && (outletError || !assignedOutletId)) {
    return (
      <ScrollView
        style={styles.root}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              refreshAssignedOutlet();
              loadDashboard(true);
            }}
            colors={[colors.primary]}
          />
        }
      >
        <Card style={styles.errorCard}>
          <Ionicons name="storefront-outline" size={32} color={colors.danger} />
          <Text style={styles.errorTitle}>No Counter Outlet Assigned</Text>
          <Text style={styles.errorText}>
            {outletError ||
              'Your cashier account is not linked to a canteen outlet yet. Contact the Canteen Manager.'}
          </Text>
          <Button title="Retry Assignment" size="sm" onPress={refreshAssignedOutlet} />
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadDashboard(true)}
          colors={[colors.primary]}
        />
      }
    >
      {/* Locked Counter Outlet Header Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.flexOne}>
            <Text style={styles.heroEyebrow}>COUNTER POS TERMINAL</Text>
            <Text style={styles.heroTitle} numberOfLines={1}>
              {assignedOutlet?.name || 'Loading Outlet...'}
            </Text>
            <Text style={styles.heroSub}>
              Code: {assignedOutlet?.code || '--'} •{' '}
              {assignedOutlet?.openingTime || '08:00'} - {assignedOutlet?.closingTime || '16:30'}
            </Text>
          </View>
          <View style={styles.livePill}>
            <View
              style={[
                styles.liveDot,
                { backgroundColor: error ? colors.danger : '#22C55E' },
              ]}
            />
            <Text style={styles.liveText}>{error ? 'Sync Issue' : 'Live'}</Text>
          </View>
        </View>

        <View style={styles.heroActions}>
          <TouchableOpacity
            style={styles.heroBtnPrimary}
            onPress={() => navigation.navigate('OrdersTab', { initialMode: 'PLACE_ORDER' })}
          >
            <Ionicons name="add-circle" size={18} color={colors.primary} />
            <Text style={styles.heroBtnPrimaryText}>New Counter Order</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.heroBtnSecondary}
            onPress={() => navigation.navigate('OrdersTab', { initialMode: 'LIVE_QUEUE' })}
          >
            <Ionicons name="receipt-outline" size={17} color={colors.white} />
            <Text style={styles.heroBtnSecondaryText}>
              Queue ({activeQueue.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {error ? (
        <Card style={styles.errorBanner}>
          <Ionicons name="warning-outline" size={18} color={colors.danger} />
          <Text style={styles.errorTextInline}>{error}</Text>
          <TouchableOpacity onPress={() => loadDashboard(true)}>
            <Text style={styles.retryLink}>Retry</Text>
          </TouchableOpacity>
        </Card>
      ) : null}

      {/* FIFO Incoming Placed Order Priority Alert */}
      {currentIncomingOrder ? (
        <Card style={styles.incomingCard}>
          <View style={styles.rowBetween}>
            <View style={styles.rowCenterGap}>
              <Ionicons name="notifications" size={18} color={colors.warning} />
              <Text style={styles.incomingTitle}>
                New Order {currentIncomingOrder.token || `#${currentIncomingOrder.id}`}
              </Text>
            </View>
            <Badge
              text={
                placedQueue.length > 1
                  ? `1 of ${placedQueue.length} pending`
                  : 'Incoming'
              }
              variant="warning"
            />
          </View>

          <View style={styles.rowBetween}>
            <Text style={styles.customerName}>
              {getCustomerDisplayName(currentIncomingOrder)}
            </Text>
            <Badge
              text={
                currentIncomingOrder.payment?.method ||
                currentIncomingOrder.paymentMethod ||
                'Counter Cash'
              }
              variant="info"
            />
          </View>

          <View style={styles.itemsBox}>
            {Array.isArray(currentIncomingOrder.items) &&
            currentIncomingOrder.items.length > 0 ? (
              currentIncomingOrder.items.map((item, idx) => {
                const qty = Number(item.quantity ?? item.qty ?? 1) || 1;
                const price = Number(item.unitPrice ?? item.price ?? 0);
                const lineTotal = Number(item.totalPrice ?? item.subtotal ?? price * qty);
                return (
                  <View key={item.id || item.menuItemId || idx} style={styles.rowBetween}>
                    <Text style={styles.itemLine}>
                      {qty}x {item.name || item.itemName || 'Menu Item'}
                    </Text>
                    <Text style={styles.itemPrice}>{formatCurrencyInr(lineTotal)}</Text>
                  </View>
                );
              })
            ) : (
              <Text style={styles.itemLine}>
                {getOrderItemsCount(currentIncomingOrder)} Item(s)
              </Text>
            )}
          </View>

          <View style={styles.rowBetween}>
            <Text style={styles.totalLabel}>Order Total</Text>
            <Text style={styles.totalAmount}>
              {formatCurrencyInr(
                currentIncomingOrder.totalAmount ?? currentIncomingOrder.total ?? 0
              )}
            </Text>
          </View>

          <View style={styles.btnRow}>
            <Button
              title="Reject"
              variant="danger"
              size="sm"
              disabled={Boolean(actionOrderId)}
              onPress={() => handleRejectOrder(currentIncomingOrder)}
              style={styles.flexOne}
            />
            <Button
              title={actionOrderId ? 'Processing...' : 'Accept Order'}
              variant="primary"
              size="sm"
              disabled={Boolean(actionOrderId)}
              onPress={() => handleAcceptOrder(currentIncomingOrder)}
              style={styles.flexOne}
            />
          </View>
        </Card>
      ) : null}

      {/* 2x2 Today's POS Metrics */}
      <View style={styles.kpiGrid}>
        <KpiCard
          icon="cash-outline"
          tint="#16A34A"
          bg="#DCFCE7"
          label="Today's Sales"
          value={formatCurrencyInr(todaySalesValue)}
          sub="Live revenue"
        />
        <KpiCard
          icon="cart-outline"
          tint="#0284C7"
          bg="#E0F2FE"
          label="Total Orders"
          value={String(totalOrdersValue)}
          sub="Today's count"
        />
        <KpiCard
          icon="time-outline"
          tint={activeQueue.length > 5 ? '#DC2626' : '#D97706'}
          bg={activeQueue.length > 5 ? '#FEE2E2' : '#FEF3C7'}
          label="Active Queue"
          value={String(activeQueue.length)}
          sub="In preparation"
        />
        <KpiCard
          icon="checkmark-done-outline"
          tint="#1E3A8A"
          bg="#E8F0FE"
          label="Completed"
          value={String(summary?.completedOrders ?? completedCount)}
          sub="Collected today"
        />
      </View>

      {/* Current Order Queue Preview */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Current Order Queue ({activeQueue.length})</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('OrdersTab', { initialMode: 'LIVE_QUEUE' })}
          >
            <Text style={styles.linkText}>Open Queue</Text>
          </TouchableOpacity>
        </View>

        {activeQueue.length === 0 ? (
          <Text style={styles.emptyText}>No active orders in your outlet queue right now.</Text>
        ) : (
          activeQueue.slice(0, 5).map((ord, idx) => {
            const ordId = ord.id ?? ord.orderId;
            const status = ord.status || 'Placed';
            const isReady = /^(ready for pickup|ready)$/i.test(String(status).trim());
            const itemsCount = getOrderItemsCount(ord);
            return (
              <View key={ordId ?? idx} style={styles.queueRow}>
                <View style={styles.flexOne}>
                  <Text style={styles.queueToken}>
                    {ord.token || ord.orderNumber || `#${ordId}`}
                  </Text>
                  <Text style={styles.queueMeta} numberOfLines={1}>
                    {getCustomerDisplayName(ord)} • {itemsCount} item{itemsCount === 1 ? '' : 's'} •{' '}
                    {formatCurrencyInr(ord.totalAmount ?? ord.total ?? 0)}
                  </Text>
                </View>
                <View style={styles.queueRight}>
                  <Badge text={status} variant={badgeVariantForStatus(status)} />
                  {isReady ? (
                    <TouchableOpacity
                      style={styles.collectBtn}
                      disabled={Boolean(actionOrderId)}
                      onPress={() => handleConfirmPickup(ord)}
                    >
                      <Ionicons name="checkmark" size={14} color={colors.white} />
                      <Text style={styles.collectText}>Collect</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            );
          })
        )}
      </Card>

      {/* Payment Methods Breakdown */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Payment Methods Breakdown</Text>
          <Text style={styles.breakdownTotal}>
            {formatCurrencyInr(paymentBreakdown.totalSales)}
          </Text>
        </View>

        <View style={styles.barTrack}>
          {paymentBreakdown.totalSales > 0 ? (
            <>
              {paymentBreakdown.cash > 0 ? (
                <View style={[styles.barSlice, { flex: paymentBreakdown.cash, backgroundColor: '#1E3A8A' }]} />
              ) : null}
              {paymentBreakdown.upi > 0 ? (
                <View style={[styles.barSlice, { flex: paymentBreakdown.upi, backgroundColor: '#0284C7' }]} />
              ) : null}
              {paymentBreakdown.cardWallet > 0 ? (
                <View style={[styles.barSlice, { flex: paymentBreakdown.cardWallet, backgroundColor: '#16A34A' }]} />
              ) : null}
              {paymentBreakdown.other > 0 ? (
                <View style={[styles.barSlice, { flex: paymentBreakdown.other, backgroundColor: '#94A3B8' }]} />
              ) : null}
            </>
          ) : (
            <View style={[styles.barSlice, { flex: 1, backgroundColor: colors.border }]} />
          )}
        </View>

        <View style={styles.legendGrid}>
          <LegendItem color="#1E3A8A" label="Cash" pct={paymentBreakdown.cashPct} value={paymentBreakdown.cash} />
          <LegendItem color="#0284C7" label="UPI / QR" pct={paymentBreakdown.upiPct} value={paymentBreakdown.upi} />
          <LegendItem color="#16A34A" label="Card / Wallet" pct={paymentBreakdown.cardPct} value={paymentBreakdown.cardWallet} />
        </View>
      </Card>

      {/* Top Selling Items */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Top Selling Today</Text>
        {topSelling.length === 0 ? (
          <Text style={styles.emptyText}>No top-selling item metrics returned yet.</Text>
        ) : (
          topSelling.slice(0, 5).map((item, idx) => (
            <View key={item.id || item.menuItemId || idx} style={styles.listRow}>
              <View style={styles.rankBadge}>
                <Text style={styles.rankText}>{idx + 1}</Text>
              </View>
              <Text style={[styles.itemLine, styles.flexOne]} numberOfLines={1}>
                {readVal(item, 'itemName', 'name', 'title')}
              </Text>
              <Text style={styles.itemCount}>
                {Number(item.quantitySold ?? item.count ?? item.orders ?? 0)} sold
              </Text>
            </View>
          ))
        )}
      </Card>

      {/* Quick Staff HR Self-Service */}
      <Text style={styles.sectionTitle}>Staff Self-Service & Shift</Text>
      <View style={styles.quickGrid}>
        {QUICK_HR_LINKS.map((item) => (
          <TouchableOpacity
            key={item.route}
            style={styles.quickTile}
            onPress={() => navigation.navigate(item.route)}
          >
            <View style={[styles.quickIcon, { backgroundColor: `${item.color}18` }]}>
              <Ionicons name={item.icon} size={20} color={item.color} />
            </View>
            <Text style={styles.quickLabel}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {feedback.length > 0 ? (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Recent Outlet Feedback ({feedback.length})</Text>
          {feedback.slice(0, 2).map((fb, idx) => (
            <View key={fb.id ?? idx} style={styles.feedbackRow}>
              <Text style={styles.queueToken}>
                {readVal(fb, 'customerName', 'studentName')} • Rating {fb.rating ?? '--'}/5
              </Text>
              <Text style={styles.emptyText}>
                {readVal(fb, 'comment', 'message', 'feedback')}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}
    </ScrollView>
  );
}

function KpiCard({ icon, tint, bg, label, value, sub }) {
  return (
    <View style={styles.kpiCard}>
      <View style={[styles.kpiIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <Text style={styles.kpiValue} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={styles.kpiSub}>{sub}</Text>
    </View>
  );
}

function LegendItem({ color, label, pct, value }) {
  return (
    <View style={styles.legendRow}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={[styles.legendLabel, styles.flexOne]}>
        {label} ({pct}%)
      </Text>
      <Text style={styles.legendVal}>{formatCurrencyInr(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  flexOne: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowCenterGap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: 12,
    ...shadows.small,
  },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  heroEyebrow: { fontSize: 10, fontWeight: '700', color: colors.primaryLight, letterSpacing: 0.9 },
  heroTitle: { ...typography.header, color: colors.white, fontSize: 20, marginTop: 2 },
  heroSub: { ...typography.caption, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  heroActions: { flexDirection: 'row', gap: 10 },
  heroBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.white,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
  },
  heroBtnPrimaryText: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  heroBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  heroBtnSecondaryText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  errorCard: { padding: 20, alignItems: 'center', gap: 10 },
  errorTitle: { ...typography.title, color: colors.text },
  errorText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  errorBanner: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerLight,
    borderColor: '#FECACA',
  },
  errorTextInline: { ...typography.caption, color: colors.danger, flex: 1 },
  retryLink: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  incomingCard: {
    padding: 14,
    gap: 10,
    borderWidth: 1.5,
    borderColor: colors.warning,
    backgroundColor: '#FFFBEB',
  },
  incomingTitle: { ...typography.title, fontSize: 15, color: colors.text },
  customerName: { ...typography.subtitle, color: colors.text },
  itemsBox: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.sm,
    padding: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemLine: { ...typography.body, fontSize: 13, fontWeight: '600', color: colors.text },
  itemPrice: { ...typography.body, fontSize: 13, fontWeight: '700', color: colors.text },
  totalLabel: { ...typography.subtitle, color: colors.textSecondary },
  totalAmount: { ...typography.title, color: colors.primary },
  btnRow: { flexDirection: 'row', gap: 10 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 4,
    ...shadows.small,
  },
  kpiIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  kpiValue: { fontSize: 19, fontWeight: '800', color: colors.text },
  kpiLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  kpiSub: { fontSize: 11, color: colors.textMuted },
  card: { padding: 14, gap: 10 },
  cardTitle: { ...typography.title, fontSize: 15, color: colors.text },
  linkText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  emptyText: { ...typography.caption, color: colors.textMuted },
  queueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  queueToken: { ...typography.subtitle, fontSize: 13.5, color: colors.text },
  queueMeta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  queueRight: { alignItems: 'flex-end', gap: 6 },
  collectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.success,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  collectText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  breakdownTotal: { ...typography.subtitle, color: colors.primary, fontWeight: '700' },
  barTrack: {
    flexDirection: 'row',
    height: 10,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  barSlice: { height: '100%' },
  legendGrid: { gap: 6, marginTop: 2 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { ...typography.caption, color: colors.textSecondary },
  legendVal: { ...typography.caption, fontWeight: '700', color: colors.text },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rankBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: { fontSize: 11, fontWeight: '800', color: colors.primary },
  itemCount: { fontSize: 12, fontWeight: '700', color: colors.secondary },
  sectionTitle: { ...typography.title, fontSize: 15, color: colors.text, marginTop: 4 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickTile: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...shadows.small,
  },
  quickIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 13, fontWeight: '600', color: colors.text, flex: 1 },
  feedbackRow: { paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border, gap: 2 },
});
