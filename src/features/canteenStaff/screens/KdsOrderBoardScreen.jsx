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
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useAuth } from '../../../context/AuthContext';
import { useKds } from '../context/KdsContext';
import kdsApi from '../services/kdsApi';
import {
  badgeVariantForStatus,
  formatCurrencyInr,
  formatDateTimeShort,
  getCustomerDisplayName,
  getOrderItemsCount,
  isSameIstDate,
  isStatusAccepted,
  isStatusCompleted,
  isStatusPreparing,
  isStatusReady,
  isWithinDaysIst,
} from '../utils/kdsHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

const DATE_FILTERS = [
  { id: 'TODAY', label: 'Today' },
  { id: 'WEEK', label: '7 Days' },
  { id: 'MONTH', label: '30 Days' },
  { id: 'ALL', label: 'All' },
];

const STATUS_FILTERS = ['ALL', 'Accepted', 'Preparing', 'Ready for Pickup', 'Cancelled'];

export default function KdsOrderBoardScreen({ navigation }) {
  const { user } = useAuth();
  const { assignedOutletId, refreshAssignedOutlet, setKdsCounts } = useKds();

  const [viewMode, setViewMode] = useState('active'); // 'active' | 'completed'
  const [dateFilter, setDateFilter] = useState('TODAY');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [orders, setOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [detailOrder, setDetailOrder] = useState(null);

  const operatorName = user?.fullName || user?.name || 'Kitchen Staff';

  const loadOrders = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        let outletId = assignedOutletId;
        if (!outletId) {
          const resolved = await refreshAssignedOutlet();
          outletId = resolved?.outletId ? String(resolved.outletId) : null;
        }
        const list = await kdsApi.getApprovedOrders(outletId);
        setOrders(list || []);
        setKdsCounts({
          active: (list || []).filter(
            (o) => isStatusAccepted(o.status) || isStatusPreparing(o.status)
          ).length,
          ready: (list || []).filter((o) => isStatusReady(o.status)).length,
        });
      } finally {
        setRefreshing(false);
      }
    },
    [assignedOutletId, refreshAssignedOutlet, setKdsCounts]
  );

  useFocusEffect(
    useCallback(() => {
      loadOrders(false);
    }, [loadOrders])
  );

  const dateScoped = useMemo(() => {
    if (dateFilter === 'ALL') return orders;
    return orders.filter((o) => {
      const dt = o.orderDate || o.createdAt;
      if (dateFilter === 'TODAY') return isSameIstDate(dt);
      if (dateFilter === 'WEEK') return isWithinDaysIst(dt, 7) || isSameIstDate(dt);
      if (dateFilter === 'MONTH') return isWithinDaysIst(dt, 30) || isSameIstDate(dt);
      return true;
    });
  }, [orders, dateFilter]);

  const activeList = useMemo(
    () => dateScoped.filter((o) => !isStatusCompleted(o.status)),
    [dateScoped]
  );
  const completedList = useMemo(
    () => dateScoped.filter((o) => isStatusCompleted(o.status)),
    [dateScoped]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = viewMode === 'active' ? activeList : completedList;
    return base
      .filter((o) => {
        if (viewMode === 'active' && statusFilter !== 'ALL') {
          if (String(o.status || '').toLowerCase() !== statusFilter.toLowerCase()) {
            return false;
          }
        }
        if (q) {
          const hay = `${o.token || ''} ${o.orderNumber || ''} ${getCustomerDisplayName(o)} ${o.id || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          (new Date(b.orderDate || b.createdAt || 0).getTime() || 0) -
          (new Date(a.orderDate || a.createdAt || 0).getTime() || 0)
      );
  }, [viewMode, activeList, completedList, statusFilter, search]);

  const handleTransition = async (ord, kind) => {
    try {
      setBusy(true);
      if (kind === 'start') {
        await kdsApi.startPreparation(ord, operatorName);
      } else if (kind === 'ready') {
        await kdsApi.markReadyForPickup(ord, operatorName);
      } else if (kind === 'collect') {
        await kdsApi.confirmPickupHandover(ord, operatorName);
      }
      setDetailOrder(null);
      await loadOrders(false);
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Unable to update order milestone.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <View style={styles.modeRow}>
          <TouchableOpacity
            style={[styles.modeBtn, viewMode === 'active' && styles.modeBtnActive]}
            onPress={() => setViewMode('active')}
          >
            <Text style={[styles.modeText, viewMode === 'active' && styles.modeTextActive]}>
              Active Board ({activeList.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, viewMode === 'completed' && styles.modeBtnActive]}
            onPress={() => setViewMode('completed')}
          >
            <Text style={[styles.modeText, viewMode === 'completed' && styles.modeTextActive]}>
              Collected ({completedList.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadOrders(true)}
            colors={[colors.primary]}
          />
        }
      >
        <Card style={styles.filterCard}>
          <View style={styles.rowBetween}>
            <Input
              icon="search-outline"
              placeholder="Search token, customer, #order..."
              value={search}
              onChangeText={setSearch}
              containerStyle={styles.flexOne}
            />
            <TouchableOpacity
              style={styles.verifyBtn}
              onPress={() => navigation.navigate('KdsVerifyPickup')}
            >
              <Ionicons name="qr-code-outline" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.chipWrap}>
            {DATE_FILTERS.map((df) => (
              <TouchableOpacity
                key={df.id}
                style={[styles.chip, dateFilter === df.id && styles.chipActive]}
                onPress={() => setDateFilter(df.id)}
              >
                <Text style={[styles.chipText, dateFilter === df.id && styles.chipTextActive]}>
                  {df.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {viewMode === 'active' ? (
            <View style={styles.chipWrap}>
              {STATUS_FILTERS.map((st) => (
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
          ) : null}
        </Card>

        {visible.length === 0 ? (
          <Card style={styles.card}>
            <Text style={styles.emptyText}>
              No Cashier-approved orders found for this filter.
            </Text>
          </Card>
        ) : (
          visible.map((ord, idx) => {
            const ordId = ord.id ?? ord.orderId;
            const accepted = isStatusAccepted(ord.status);
            const preparing = isStatusPreparing(ord.status);
            const ready = isStatusReady(ord.status);

            return (
              <TouchableOpacity
                key={ordId ?? idx}
                activeOpacity={0.85}
                onPress={() => setDetailOrder(ord)}
              >
                <Card style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flexOne}>
                      <Text style={styles.title}>
                        {ord.token || ord.orderNumber || `Order #${ordId}`}
                      </Text>
                      <Text style={styles.subText}>
                        {getCustomerDisplayName(ord)} •{' '}
                        {formatDateTimeShort(ord.orderDate || ord.createdAt)}
                      </Text>
                    </View>
                    <Badge text={ord.status} variant={badgeVariantForStatus(ord.status)} />
                  </View>

                  <View style={styles.rowBetween}>
                    <Text style={styles.subText}>
                      {getOrderItemsCount(ord)} item(s) •{' '}
                      {ord.payment?.method || ord.paymentMethod || 'Paid'}
                    </Text>
                    <Text style={styles.priceText}>
                      {formatCurrencyInr(ord.totalAmount ?? ord.total ?? 0)}
                    </Text>
                  </View>

                  {accepted || preparing || ready ? (
                    <View style={styles.btnRow}>
                      {accepted ? (
                        <Button
                          title="Start Preparing"
                          size="sm"
                          disabled={busy}
                          onPress={() => handleTransition(ord, 'start')}
                          style={styles.flexOne}
                        />
                      ) : null}
                      {preparing ? (
                        <Button
                          title="Mark Ready"
                          size="sm"
                          disabled={busy}
                          onPress={() => handleTransition(ord, 'ready')}
                          style={styles.flexOne}
                        />
                      ) : null}
                      {ready ? (
                        <Button
                          title="Verify & Collect"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onPress={() =>
                            navigation.navigate('KdsVerifyPickup', {
                              token: ord.token || String(ordId),
                            })
                          }
                          style={styles.flexOne}
                        />
                      ) : null}
                    </View>
                  ) : null}
                </Card>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Order Details Modal */}
      <Modal
        visible={Boolean(detailOrder)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailOrder(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.rowBetween}>
                <Text style={styles.modalTitle}>
                  {detailOrder?.token || `Order #${detailOrder?.id ?? ''}`}
                </Text>
                <Badge
                  text={detailOrder?.status || '--'}
                  variant={badgeVariantForStatus(detailOrder?.status)}
                />
              </View>
              <Text style={styles.subText}>
                Customer: {getCustomerDisplayName(detailOrder)}
              </Text>
              <Text style={styles.subText}>
                Payment: {detailOrder?.payment?.method || detailOrder?.paymentMethod || 'Paid'} •{' '}
                {detailOrder?.paymentStatus || 'Paid'}
              </Text>

              <Text style={styles.sectionLabel}>Items</Text>
              {Array.isArray(detailOrder?.items) && detailOrder.items.length > 0 ? (
                detailOrder.items.map((it, i) => (
                  <View key={it.id || i} style={styles.detailRow}>
                    <Text style={[styles.title, styles.flexOne]}>
                      {it.quantity ?? 1}x {it.name || it.itemName}
                    </Text>
                    <Text style={styles.priceText}>
                      {formatCurrencyInr(
                        it.totalPrice ?? Number(it.unitPrice || it.price || 0) * Number(it.quantity || 1)
                      )}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={styles.subText}>{getOrderItemsCount(detailOrder)} item(s)</Text>
              )}

              <View style={[styles.btnRow, { marginTop: 12 }]}>
                {detailOrder && isStatusAccepted(detailOrder.status) ? (
                  <Button
                    title="Start Preparing"
                    size="sm"
                    disabled={busy}
                    onPress={() => handleTransition(detailOrder, 'start')}
                    style={styles.flexOne}
                  />
                ) : null}
                {detailOrder && isStatusPreparing(detailOrder.status) ? (
                  <Button
                    title="Mark Ready"
                    size="sm"
                    disabled={busy}
                    onPress={() => handleTransition(detailOrder, 'ready')}
                    style={styles.flexOne}
                  />
                ) : null}
                {detailOrder && isStatusReady(detailOrder.status) ? (
                  <Button
                    title="Mark Collected"
                    size="sm"
                    disabled={busy}
                    onPress={() => handleTransition(detailOrder, 'collect')}
                    style={styles.flexOne}
                  />
                ) : null}
                <Button
                  title="Close"
                  size="sm"
                  variant="outline"
                  onPress={() => setDetailOrder(null)}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flexOne: { flex: 1 },
  topBar: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    padding: spacing.md,
  },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeBtn: {
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  modeText: { fontSize: 12.5, fontWeight: '700', color: colors.textSecondary },
  modeTextActive: { color: colors.white },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  filterCard: { padding: 14, gap: 10 },
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  verifyBtn: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 11,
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
  priceText: { fontSize: 14.5, fontWeight: '800', color: colors.primary },
  btnRow: { flexDirection: 'row', gap: 8 },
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
    gap: 8,
    ...shadows.large,
  },
  modalTitle: { ...typography.title, color: colors.text },
  sectionLabel: { ...typography.caption, fontWeight: '700', color: colors.text, marginTop: 8 },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
});
