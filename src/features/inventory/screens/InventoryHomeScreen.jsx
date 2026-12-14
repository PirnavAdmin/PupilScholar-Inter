import React, { useCallback, useMemo, useState } from 'react';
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
import { useInventory } from '../context/InventoryContext';
import {
  formatCurrencyInr,
  formatDateShort,
  getItemStockValue,
  inventoryBadgeVariant,
  readVal,
} from '../utils/inventoryHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

export default function InventoryHomeScreen({ navigation }) {
  const { user } = useAuth();
  const {
    items,
    movements,
    orders,
    dashboardKpis,
    profile,
    error,
    refreshInventory,
  } = useInventory();

  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    setRefreshing(true);
    await refreshInventory();
    setRefreshing(false);
  }, [refreshInventory]);

  useFocusEffect(
    useCallback(() => {
      refreshInventory();
    }, [refreshInventory])
  );

  const lowStockItems = useMemo(
    () => items.filter((i) => i.status === 'Active' && i.quantity < i.minStock),
    [items]
  );

  const metrics = useMemo(() => {
    const totalItems = dashboardKpis?.totalItems ?? items.length;
    const totalValue =
      dashboardKpis?.totalStockValue ??
      items.reduce((sum, i) => sum + getItemStockValue(i), 0);
    const lowCount = dashboardKpis?.lowStockCount ?? lowStockItems.length;
    const pendingOrders =
      dashboardKpis?.pendingOrdersCount ??
      orders.filter((o) => String(o.status || '').toLowerCase() === 'pending').length;
    return { totalItems, totalValue, lowCount, pendingOrders };
  }, [dashboardKpis, items, lowStockItems, orders]);

  const recentMovements = useMemo(() => {
    const itemById = Object.fromEntries(items.map((i) => [String(i.id), i]));
    return movements
      .slice()
      .reverse()
      .slice(0, 8)
      .map((m) => ({
        ...m,
        itemName: m.itemName || itemById[String(m.itemId)]?.name || 'Inventory Item',
      }));
  }, [movements, items]);

  const displayName = profile?.name || user?.name || user?.fullName || 'Inventory Manager';

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={loadData}
          colors={[colors.primary]}
        />
      }
    >
      {/* Hero Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View style={styles.heroAvatar}>
            <Ionicons name="cube-outline" size={24} color={colors.white} />
          </View>
          <View style={styles.heroInfo}>
            <Text style={styles.heroEyebrow}>STORES & ASSET MANAGEMENT</Text>
            <Text style={styles.heroName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.heroSub}>
              {profile?.department || 'Central Stores'} • {formatCurrencyInr(metrics.totalValue)} Stock
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.heroCta}
          onPress={() => navigation.navigate('StockInTab')}
        >
          <Ionicons name="arrow-down-circle-outline" size={16} color={colors.primary} />
          <Text style={styles.heroCtaText}>Receive New Stock</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <Button title="Retry Live Fetch" size="sm" variant="danger" onPress={loadData} />
        </Card>
      ) : null}

      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        {[
          {
            label: 'Total Items',
            value: String(metrics.totalItems),
            sub: 'Active catalog SKUs',
            icon: 'layers-outline',
            tone: colors.primary,
            onPress: () => navigation.navigate('ItemsTab'),
          },
          {
            label: 'Stock Value',
            value: formatCurrencyInr(metrics.totalValue),
            sub: 'Weighted valuation',
            icon: 'wallet-outline',
            tone: colors.success,
            onPress: () => navigation.navigate('InventoryReports'),
          },
          {
            label: 'Low Stock Alerts',
            value: String(metrics.lowCount),
            sub: 'Below minimum level',
            icon: 'alert-circle-outline',
            tone: metrics.lowCount > 0 ? colors.danger : colors.success,
            onPress: () => navigation.navigate('InventoryNotifications'),
          },
          {
            label: 'Pending Orders',
            value: String(metrics.pendingOrders),
            sub: 'Awaiting delivery',
            icon: 'cart-outline',
            tone: colors.warning,
            onPress: () => navigation.navigate('InventoryOrders'),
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

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Store Workflows</Text>
      <View style={styles.quickGrid}>
        {[
          { label: 'Items', icon: 'cube-outline', route: 'ItemsTab' },
          { label: 'Stock In', icon: 'arrow-down-outline', route: 'StockInTab' },
          { label: 'Stock Out', icon: 'arrow-up-outline', route: 'StockOutTab' },
          { label: 'Orders', icon: 'cart-outline', route: 'InventoryOrders' },
          { label: 'Returns', icon: 'return-down-back-outline', route: 'InventoryReturns' },
          { label: 'Reports', icon: 'bar-chart-outline', route: 'InventoryReports' },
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

      {/* Stock Needs Attention */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Stock Needs Attention</Text>
        <TouchableOpacity onPress={() => navigation.navigate('InventoryNotifications')}>
          <Text style={styles.linkText}>View Alerts</Text>
        </TouchableOpacity>
      </View>
      {lowStockItems.length === 0 ? (
        <Card style={styles.listCard}>
          <Text style={styles.emptyText}>All active stock levels are above minimum thresholds.</Text>
        </Card>
      ) : (
        lowStockItems.slice(0, 4).map((item, idx) => (
          <Card key={item.id || idx} style={styles.listCard}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.itemTitle}>{item.name}</Text>
                <Text style={styles.itemSub}>
                  Code: {readVal(item, 'code')} • Min: {item.minStock} {item.unit || 'Units'}
                </Text>
              </View>
              <Badge
                text={`${item.quantity} ${item.unit || ''} left`}
                variant={item.quantity <= 0 ? 'danger' : 'warning'}
              />
            </View>
          </Card>
        ))
      )}

      {/* Recent Stock Movements */}
      <Text style={styles.sectionTitle}>Recent Stock Movements</Text>
      {recentMovements.length === 0 ? (
        <Card style={styles.listCard}>
          <Text style={styles.emptyText}>No stock transactions recorded yet.</Text>
        </Card>
      ) : (
        recentMovements.map((mv, idx) => (
          <Card key={mv.id || idx} style={styles.listCard}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.itemTitle}>{mv.itemName}</Text>
                <Text style={styles.itemSub}>
                  {formatDateShort(mv.date)} • {readVal(mv, 'department', 'recipient')} • Qty:{' '}
                  {mv.quantity}
                </Text>
              </View>
              <Badge text={readVal(mv, 'type')} variant={inventoryBadgeVariant(mv.type)} />
            </View>
          </Card>
        ))
      )}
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
    gap: spacing.sm,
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
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.white,
    paddingVertical: 9,
    borderRadius: borderRadius.md,
  },
  heroCtaText: { fontSize: 13, fontWeight: '700', color: colors.primary },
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
  emptyText: { ...typography.caption, color: colors.textMuted },
});
