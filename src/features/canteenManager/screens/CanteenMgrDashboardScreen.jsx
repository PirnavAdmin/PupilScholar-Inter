import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import { useAuth } from '../../../context/AuthContext';
import { useCanteenManager } from '../context/CanteenManagerContext';
import canteenManagerApi, { asArray } from '../services/canteenManagerApi';
import {
  badgeVariantForStatus,
  formatCurrencyInr,
  readVal,
} from '../utils/canteenManagerHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

export default function CanteenMgrDashboardScreen({ navigation }) {
  const { user } = useAuth();
  const { outlets, selectedOutletId, setSelectedOutletId, refreshOutlets } =
    useCanteenManager();

  const [summary, setSummary] = useState({});
  const [liveOrders, setLiveOrders] = useState([]);
  const [topSelling, setTopSelling] = useState([]);
  const [stockAlerts, setStockAlerts] = useState([]);
  const [requests, setRequests] = useState([]);
  const [outletSales, setOutletSales] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      setError('');
      try {
        refreshOutlets();
        const [sumRes, liveRes, topRes, alertRes, reqRes, salesRes] =
          await Promise.allSettled([
            canteenManagerApi.getDashboardSummary(selectedOutletId),
            canteenManagerApi.getLiveOrders(selectedOutletId),
            canteenManagerApi.getTopSelling(selectedOutletId),
            canteenManagerApi.getStockAlerts(selectedOutletId),
            canteenManagerApi.getStockRequests(),
            canteenManagerApi.getOutletSales(),
          ]);

        if (sumRes.status === 'fulfilled') setSummary(sumRes.value.data || {});
        if (liveRes.status === 'fulfilled') setLiveOrders(asArray(liveRes.value.data));
        if (topRes.status === 'fulfilled') setTopSelling(asArray(topRes.value.data));
        if (alertRes.status === 'fulfilled') setStockAlerts(asArray(alertRes.value.data));
        if (reqRes.status === 'fulfilled') setRequests(reqRes.value || []);
        if (salesRes.status === 'fulfilled') setOutletSales(asArray(salesRes.value.data));

        if ([sumRes, liveRes].every((r) => r.status === 'rejected')) {
          setError(sumRes.reason?.message || 'Unable to connect to Canteen server.');
        }
      } finally {
        setRefreshing(false);
      }
    },
    [selectedOutletId, refreshOutlets]
  );

  useFocusEffect(
    useCallback(() => {
      loadDashboard(false);
    }, [loadDashboard])
  );

  const todayRevenue =
    summary?.todayRevenue ?? summary?.totalRevenue ?? summary?.revenueToday ?? 0;
  const todayOrders =
    summary?.todayOrders ?? summary?.totalOrders ?? liveOrders.length ?? 0;
  const activeQueue =
    summary?.pendingOrders ??
    liveOrders.filter((o) =>
      ['placed', 'accepted', 'preparing', 'ready for pickup'].includes(
        String(o?.status || '').toLowerCase()
      )
    ).length;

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
      {/* Hero Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View style={styles.heroAvatar}>
            <Ionicons name="restaurant-outline" size={24} color={colors.white} />
          </View>
          <View style={styles.heroInfo}>
            <Text style={styles.heroEyebrow}>CANTEEN MANAGER PORTAL</Text>
            <Text style={styles.heroName} numberOfLines={1}>
              {user?.name || user?.fullName || 'Canteen Manager'}
            </Text>
            <Text style={styles.heroSub}>
              {outlets.length} Active Outlet{outlets.length === 1 ? '' : 's'} •{' '}
              {formatCurrencyInr(todayRevenue)} Revenue Today
            </Text>
          </View>
        </View>
      </View>

      {/* Outlet Context Switcher */}
      {outlets.length > 0 ? (
        <View style={styles.chipWrap}>
          <TouchableOpacity
            style={[styles.chip, selectedOutletId === 'ALL' && styles.chipActive]}
            onPress={() => setSelectedOutletId('ALL')}
          >
            <Text style={[styles.chipText, selectedOutletId === 'ALL' && styles.chipTextActive]}>
              All Campus Outlets
            </Text>
          </TouchableOpacity>
          {outlets.map((o) => {
            const act = String(selectedOutletId) === String(o.id);
            return (
              <TouchableOpacity
                key={o.id}
                style={[styles.chip, act && styles.chipActive]}
                onPress={() => setSelectedOutletId(String(o.id))}
              >
                <Text style={[styles.chipText, act && styles.chipTextActive]}>{o.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      {error ? (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <Button
            title="Retry"
            size="sm"
            variant="danger"
            onPress={() => loadDashboard(false)}
          />
        </Card>
      ) : null}

      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        {[
          {
            label: "Today's Revenue",
            value: formatCurrencyInr(todayRevenue),
            sub: 'Completed & settled',
            icon: 'cash-outline',
            tone: colors.success,
            onPress: () => navigation.navigate('CanteenMgrReports'),
          },
          {
            label: 'Total Orders',
            value: String(todayOrders),
            sub: `${activeQueue} in live queue`,
            icon: 'receipt-outline',
            tone: colors.primary,
            onPress: () => navigation.navigate('OrdersTab'),
          },
          {
            label: 'Stock Alerts',
            value: String(stockAlerts.length),
            sub: 'Low ingredient items',
            icon: 'alert-circle-outline',
            tone: stockAlerts.length > 0 ? colors.danger : colors.success,
            onPress: () => navigation.navigate('InventoryTab'),
          },
          {
            label: 'Kitchen Requests',
            value: String(requests.length),
            sub: 'Pending dispatch',
            icon: 'cube-outline',
            tone: colors.warning,
            onPress: () => navigation.navigate('InventoryTab'),
          },
        ].map((kpi) => (
          <TouchableOpacity
            key={kpi.label}
            style={styles.kpiTile}
            onPress={kpi.onPress}
            activeOpacity={0.85}
          >
            <View style={styles.kpiTop}>
              <Ionicons name={kpi.icon} size={18} color={kpi.tone} />
              <Text style={[styles.kpiValue, { color: kpi.tone }]} numberOfLines={1}>
                {kpi.value}
              </Text>
            </View>
            <Text style={styles.kpiLabel}>{kpi.label}</Text>
            <Text style={styles.kpiSub}>{kpi.sub}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Quick Shortcuts */}
      <Text style={styles.sectionTitle}>Operations Shortcuts</Text>
      <View style={styles.quickGrid}>
        {[
          { label: 'Orders Queue', icon: 'receipt-outline', route: 'OrdersTab' },
          { label: 'Menu Items', icon: 'fast-food-outline', route: 'MenuTab' },
          { label: 'Wallets & TopUps', icon: 'wallet-outline', route: 'CanteenMgrWallets' },
          { label: 'Outlets', icon: 'storefront-outline', route: 'CanteenMgrOutlets' },
          { label: 'Feedback', icon: 'chatbox-ellipses-outline', route: 'CanteenMgrFeedback' },
          { label: 'Reports', icon: 'bar-chart-outline', route: 'CanteenMgrReports' },
        ].map((act) => (
          <TouchableOpacity
            key={act.label}
            style={styles.quickBtn}
            onPress={() => navigation.navigate(act.route)}
            activeOpacity={0.8}
          >
            <Ionicons name={act.icon} size={20} color={colors.primary} />
            <Text style={styles.quickLabel}>{act.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Live Order Queue */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Live Order Queue ({liveOrders.length})</Text>
        <TouchableOpacity onPress={() => navigation.navigate('OrdersTab')}>
          <Text style={styles.linkText}>Manage All</Text>
        </TouchableOpacity>
      </View>
      {liveOrders.length === 0 ? (
        <Card style={styles.listCard}>
          <Text style={styles.emptyText}>No live kitchen orders in the queue.</Text>
        </Card>
      ) : (
        liveOrders.slice(0, 4).map((ord, idx) => (
          <Card key={ord.id ?? idx} style={styles.listCard}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.itemTitle}>
                  Token {readVal(ord, 'token', 'tokenNumber', 'id')} •{' '}
                  {readVal(ord, 'customerName')}
                </Text>
                <Text style={styles.itemSub}>
                  {readVal(ord, 'outletName')} • {formatCurrencyInr(ord.totalAmount ?? ord.amount)}
                </Text>
              </View>
              <Badge text={readVal(ord, 'status')} variant={badgeVariantForStatus(ord.status)} />
            </View>
          </Card>
        ))
      )}

      {/* Top Selling & Outlet Sales */}
      {topSelling.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Top Selling Dishes</Text>
          {topSelling.slice(0, 4).map((item, idx) => (
            <Card key={item.menuItemId ?? idx} style={styles.listCard}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.itemTitle}>{readVal(item, 'name', 'itemName')}</Text>
                  <Text style={styles.itemSub}>
                    {readVal(item, 'category')} • Sold: {readVal(item, 'totalSold', 'quantity')}
                  </Text>
                </View>
                <Text style={styles.valText}>
                  {formatCurrencyInr(item.revenue ?? item.totalRevenue ?? 0)}
                </Text>
              </View>
            </Card>
          ))}
        </>
      ) : null}

      {outletSales.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Outlet-Wise Sales</Text>
          {outletSales.map((o, idx) => (
            <Card key={o.outletId ?? idx} style={styles.listCard}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.itemTitle}>{readVal(o, 'outletName', 'name')}</Text>
                  <Text style={styles.itemSub}>Orders: {readVal(o, 'orderCount', 'orders')}</Text>
                </View>
                <Text style={styles.valText}>
                  {formatCurrencyInr(o.revenue ?? o.totalSales ?? 0)}
                </Text>
              </View>
            </Card>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    ...shadows.large,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  heroAvatar: {
    width: 46,
    height: 46,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroInfo: { flex: 1 },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
    letterSpacing: 0.8,
  },
  heroName: { fontSize: 18, fontWeight: '800', color: colors.white },
  heroSub: { fontSize: 12, color: 'rgba(255,255,255,0.88)', marginTop: 2 },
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
  errorCard: { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', padding: 14, gap: 8 },
  errorText: { ...typography.caption, color: colors.danger },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  kpiTile: {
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
  kpiTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 4 },
  kpiValue: { fontSize: 17, fontWeight: '800', flexShrink: 1 },
  kpiLabel: { ...typography.subtitle, fontSize: 13, color: colors.text },
  kpiSub: { ...typography.caption, fontSize: 11, color: colors.textMuted },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  sectionTitle: { ...typography.title, fontSize: 15, color: colors.text, marginTop: spacing.xs },
  linkText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  quickBtn: {
    flexBasis: '30%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
    ...shadows.small,
  },
  quickLabel: { fontSize: 11, fontWeight: '700', color: colors.text, textAlign: 'center' },
  listCard: { padding: 14 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  flexOne: { flex: 1 },
  itemTitle: { ...typography.subtitle, color: colors.text },
  itemSub: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  valText: { fontSize: 13, fontWeight: '800', color: colors.primary },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
