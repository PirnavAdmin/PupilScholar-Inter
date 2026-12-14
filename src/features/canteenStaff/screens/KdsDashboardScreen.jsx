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
import { useAuth } from '../../../context/AuthContext';
import { useKds } from '../context/KdsContext';
import kdsApi from '../services/kdsApi';
import {
  badgeVariantForStatus,
  getCustomerDisplayName,
  getOrderItemsCount,
  isSameIstDate,
  isStatusAccepted,
  isStatusCompleted,
  isStatusPreparing,
  isStatusReady,
  readVal,
} from '../utils/kdsHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

const QUICK_LINKS = [
  { label: 'Kitchen KDS', icon: 'flame-outline', route: 'KdsTab', isTab: true, color: '#EA580C' },
  { label: 'Verify Pickup', icon: 'qr-code-outline', route: 'KdsVerifyPickup', isTab: false, color: '#16A34A' },
  { label: 'Expiry Check', icon: 'alert-circle-outline', route: 'KdsExpiryTracking', isTab: false, color: '#DC2626' },
  { label: 'Request Stock', icon: 'send-outline', route: 'KdsStockRequests', isTab: false, color: '#0284C7' },
  { label: 'My Attendance', icon: 'finger-print-outline', route: 'KdsAttendance', isTab: false, color: '#0F766E' },
  { label: 'Staff Leave', icon: 'calendar-outline', route: 'KdsLeave', isTab: false, color: '#7C3AED' },
];

export default function KdsDashboardScreen({ navigation }) {
  const { user } = useAuth();
  const {
    assignedOutlet,
    assignedOutletId,
    outletLoading,
    outletError,
    refreshAssignedOutlet,
    setKdsCounts,
  } = useKds();

  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [stockRequests, setStockRequests] = useState([]);
  const [todayAtt, setTodayAtt] = useState(null);
  const [inventoryRestricted, setInventoryRestricted] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [punchBusy, setPunchBusy] = useState(false);
  const [error, setError] = useState('');

  const operatorName = user?.fullName || user?.name || 'Kitchen Staff';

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

        const [ordRes, invRes, reqRes, attRes] = await Promise.allSettled([
          kdsApi.getApprovedOrders(outletId),
          kdsApi.getKitchenInventory(outletId),
          kdsApi.getStockRequests(outletId),
          kdsApi.getMyTodayStatus(),
        ]);

        if (ordRes.status === 'fulfilled') {
          const list = ordRes.value || [];
          setOrders(list);
          setKdsCounts({
            active: list.filter(
              (o) => isStatusAccepted(o.status) || isStatusPreparing(o.status)
            ).length,
            ready: list.filter((o) => isStatusReady(o.status)).length,
          });
        } else {
          setError(ordRes.reason?.message || 'Unable to load kitchen orders.');
        }

        if (invRes.status === 'fulfilled') {
          setInventory(invRes.value || []);
          setInventoryRestricted(false);
        } else if (invRes.reason?.status === 403) {
          setInventoryRestricted(true);
        }

        if (reqRes.status === 'fulfilled') setStockRequests(reqRes.value || []);
        if (attRes.status === 'fulfilled') setTodayAtt(attRes.value?.data || null);
      } finally {
        setRefreshing(false);
      }
    },
    [assignedOutletId, refreshAssignedOutlet, setKdsCounts]
  );

  useFocusEffect(
    useCallback(() => {
      loadDashboard(false);
    }, [loadDashboard])
  );

  const todayOrders = useMemo(
    () => orders.filter((o) => isSameIstDate(o.orderDate || o.createdAt)),
    [orders]
  );

  const activeKitchenOrders = useMemo(
    () =>
      orders
        .filter((o) => isStatusAccepted(o.status) || isStatusPreparing(o.status))
        .sort(
          (a, b) =>
            new Date(a.acceptedAt || a.createdAt || 0) -
            new Date(b.acceptedAt || b.createdAt || 0)
        ),
    [orders]
  );

  const lowStockCount = useMemo(
    () =>
      inventory.filter(
        (i) => Number(i.availableQuantity ?? 0) <= Number(i.reorderLevel ?? 0)
      ).length,
    [inventory]
  );

  const handleQuickPrepAction = async (order) => {
    const id = String(order.id ?? order.orderId);
    try {
      setBusyId(id);
      if (isStatusAccepted(order.status)) {
        await kdsApi.startPreparation(order, operatorName);
      } else if (isStatusPreparing(order.status)) {
        await kdsApi.markReadyForPickup(order, operatorName);
      }
      await loadDashboard(false);
    } catch (err) {
      Alert.alert('Kitchen Update Failed', err?.message || 'Unable to update order.');
    } finally {
      setBusyId(null);
    }
  };

  const hasIn = Boolean(todayAtt?.inTime || todayAtt?.InTime || todayAtt?.checkInTime);
  const hasOut = Boolean(todayAtt?.outTime || todayAtt?.OutTime || todayAtt?.checkOutTime);

  const handlePunch = async (kind) => {
    try {
      setPunchBusy(true);
      if (kind === 'in') await kdsApi.punchIn();
      else await kdsApi.punchOut();
      await loadDashboard(false);
    } catch (err) {
      Alert.alert('Punch Failed', err?.message || 'Unable to update shift attendance.');
    } finally {
      setPunchBusy(false);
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
        <Card style={styles.errorBox}>
          <Ionicons name="restaurant-outline" size={34} color={colors.danger} />
          <Text style={styles.cardTitle}>No Canteen Outlet Assigned</Text>
          <Text style={styles.mutedTextCenter}>
            {outletError ||
              'Contact your administrator to assign you to a canteen kitchen outlet.'}
          </Text>
          <Button title="Retry Assignment" size="sm" onPress={refreshAssignedOutlet} />
        </Card>
      </ScrollView>
    );
  }

  const hrHour = new Date().getHours();
  const greeting = hrHour < 12 ? 'Good Morning' : hrHour < 17 ? 'Good Afternoon' : 'Good Evening';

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
      {/* Hero Kitchen Banner */}
      <View style={styles.heroCard}>
        <View style={styles.rowBetween}>
          <View style={styles.flexOne}>
            <Text style={styles.heroEyebrow}>KITCHEN & COUNTER STAFF</Text>
            <Text style={styles.heroTitle} numberOfLines={1}>
              {greeting}, {operatorName.split(' ')[0]}
            </Text>
            <Text style={styles.heroSub}>
              {assignedOutlet?.name || 'Loading Outlet...'} ({assignedOutlet?.code || '--'})
            </Text>
          </View>
          <View style={styles.livePill}>
            <View
              style={[
                styles.liveDot,
                { backgroundColor: error ? colors.danger : '#22C55E' },
              ]}
            />
            <Text style={styles.liveText}>{error ? 'Sync Issue' : 'Live KDS'}</Text>
          </View>
        </View>

        <View style={styles.heroActions}>
          <TouchableOpacity
            style={styles.heroBtnPrimary}
            onPress={() => navigation.navigate('KdsTab')}
          >
            <Ionicons name="flame" size={17} color={colors.primary} />
            <Text style={styles.heroBtnPrimaryText}>
              Open KDS ({activeKitchenOrders.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.heroBtnSecondary}
            onPress={() => navigation.navigate('KdsVerifyPickup')}
          >
            <Ionicons name="qr-code-outline" size={17} color={colors.white} />
            <Text style={styles.heroBtnSecondaryText}>Verify Pickup</Text>
          </TouchableOpacity>
        </View>
      </View>

      {error ? (
        <Card style={styles.errorBanner}>
          <Ionicons name="warning-outline" size={18} color={colors.danger} />
          <Text style={styles.errorInline}>{error}</Text>
          <TouchableOpacity onPress={() => loadDashboard(true)}>
            <Text style={styles.linkText}>Retry</Text>
          </TouchableOpacity>
        </Card>
      ) : null}

      {/* Shift Punch Strip */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.flexOne}>
            <Text style={styles.cardTitle}>Today's Kitchen Shift</Text>
            <Text style={styles.subText}>
              In: {readVal(todayAtt, 'inTime', 'InTime', 'checkInTime')} • Out:{' '}
              {readVal(todayAtt, 'outTime', 'OutTime', 'checkOutTime')}
            </Text>
          </View>
          <View style={styles.punchBtns}>
            <Button
              title={hasIn ? 'Checked In' : 'Check In'}
              size="sm"
              disabled={punchBusy || hasIn}
              onPress={() => handlePunch('in')}
            />
            {hasIn && !hasOut ? (
              <Button
                title="Check Out"
                size="sm"
                variant="outline"
                disabled={punchBusy}
                onPress={() => handlePunch('out')}
              />
            ) : null}
          </View>
        </View>
      </Card>

      {/* 2x2 Today's Cashier-Approved Order Metrics */}
      <View style={styles.kpiGrid}>
        <KpiCard
          icon="checkmark-circle-outline"
          tint="#0284C7"
          bg="#E0F2FE"
          label="Accepted Queue"
          value={todayOrders.filter((o) => isStatusAccepted(o.status)).length}
          sub="Ready to start cooking"
        />
        <KpiCard
          icon="flame-outline"
          tint="#7C3AED"
          bg="#F3E8FF"
          label="Preparing"
          value={todayOrders.filter((o) => isStatusPreparing(o.status)).length}
          sub="Active on stations"
        />
        <KpiCard
          icon="notifications-outline"
          tint="#16A34A"
          bg="#DCFCE7"
          label="Ready Pickup"
          value={todayOrders.filter((o) => isStatusReady(o.status)).length}
          sub="Waiting at counter"
        />
        <KpiCard
          icon="checkmark-done-outline"
          tint="#1E3A8A"
          bg="#E8F0FE"
          label="Collected Today"
          value={todayOrders.filter((o) => isStatusCompleted(o.status)).length}
          sub="Completed handovers"
        />
      </View>

      {/* Active Kitchen Queue Preview */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>
            Kitchen Cooking Queue ({activeKitchenOrders.length})
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('KdsTab')}>
            <Text style={styles.linkText}>View KDS</Text>
          </TouchableOpacity>
        </View>

        {activeKitchenOrders.length === 0 ? (
          <Text style={styles.emptyText}>
            No Cashier-accepted orders waiting for preparation right now.
          </Text>
        ) : (
          activeKitchenOrders.slice(0, 4).map((ord, idx) => {
            const ordId = String(ord.id ?? ord.orderId);
            const accepted = isStatusAccepted(ord.status);
            return (
              <View key={ordId || idx} style={styles.queueRow}>
                <View style={styles.flexOne}>
                  <View style={styles.rowGap}>
                    <Text style={styles.tokenText}>
                      {ord.token || ord.orderNumber || `#${ordId}`}
                    </Text>
                    <Badge
                      text={ord.status}
                      variant={badgeVariantForStatus(ord.status)}
                    />
                  </View>
                  <Text style={styles.subText} numberOfLines={1}>
                    {getCustomerDisplayName(ord)} • {getOrderItemsCount(ord)} item(s)
                  </Text>
                </View>
                <Button
                  title={accepted ? 'Start Prep' : 'Mark Ready'}
                  size="sm"
                  variant={accepted ? 'primary' : 'outline'}
                  disabled={busyId === ordId}
                  onPress={() => handleQuickPrepAction(ord)}
                />
              </View>
            );
          })
        )}
      </Card>

      {/* Inventory & Requisition Status */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Kitchen Stock & Restock</Text>
          <TouchableOpacity onPress={() => navigation.navigate('InventoryTab')}>
            <Text style={styles.linkText}>Open Stock</Text>
          </TouchableOpacity>
        </View>
        {inventoryRestricted ? (
          <Text style={styles.emptyText}>
            Inventory overview is restricted for your account role.
          </Text>
        ) : (
          <View style={styles.stockSummaryRow}>
            <View style={styles.stockStat}>
              <Text style={styles.stockStatVal}>{inventory.length}</Text>
              <Text style={styles.subText}>Ingredients</Text>
            </View>
            <View style={styles.stockStat}>
              <Text
                style={[
                  styles.stockStatVal,
                  { color: lowStockCount > 0 ? colors.danger : colors.success },
                ]}
              >
                {lowStockCount}
              </Text>
              <Text style={styles.subText}>Low Stock</Text>
            </View>
            <View style={styles.stockStat}>
              <Text style={styles.stockStatVal}>{stockRequests.length}</Text>
              <Text style={styles.subText}>Requests</Text>
            </View>
          </View>
        )}
      </Card>

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Operations & HR</Text>
      <View style={styles.quickGrid}>
        {QUICK_LINKS.map((item) => (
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
    </ScrollView>
  );
}

function KpiCard({ icon, tint, bg, label, value, sub }) {
  return (
    <View style={styles.kpiCard}>
      <View style={[styles.kpiIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={styles.kpiSub}>{sub}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  flexOne: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: 12,
    ...shadows.small,
  },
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
    borderColor: 'rgba(255,255,255,0.3)',
  },
  heroBtnSecondaryText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  errorBox: { padding: 20, alignItems: 'center', gap: 10 },
  mutedTextCenter: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  errorBanner: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerLight,
    borderColor: '#FECACA',
  },
  errorInline: { ...typography.caption, color: colors.danger, flex: 1 },
  card: { padding: 14, gap: 10 },
  cardTitle: { ...typography.title, fontSize: 15, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  linkText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  emptyText: { ...typography.caption, color: colors.textMuted },
  punchBtns: { flexDirection: 'row', gap: 6 },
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
  kpiValue: { fontSize: 20, fontWeight: '800', color: colors.text },
  kpiLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  kpiSub: { fontSize: 11, color: colors.textMuted },
  queueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tokenText: { fontSize: 14, fontWeight: '800', color: colors.text },
  stockSummaryRow: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 4 },
  stockStat: { alignItems: 'center' },
  stockStatVal: { fontSize: 18, fontWeight: '800', color: colors.primary },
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
});
