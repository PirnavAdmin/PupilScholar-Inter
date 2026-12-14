import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import { useInventory } from '../context/InventoryContext';
import { colors, spacing, typography } from '../../../utils/theme';

export default function InventoryNotificationsScreen() {
  const {
    items,
    orders,
    readAlertIds,
    loading,
    refreshInventory,
    markAlertRead,
    markAllAlertsRead,
  } = useInventory();

  const lowStockAlerts = useMemo(
    () => items.filter((i) => i.status === 'Active' && i.quantity < i.minStock),
    [items]
  );

  const pendingOrderAlerts = useMemo(
    () => orders.filter((o) => String(o.status || '').toLowerCase() === 'pending'),
    [orders]
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={refreshInventory}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.topRow}>
        <Button
          title="Mark All Read"
          size="sm"
          variant="outline"
          onPress={markAllAlertsRead}
        />
      </View>

      {lowStockAlerts.length === 0 && pendingOrderAlerts.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No active low-stock or purchase order alerts.</Text>
        </Card>
      ) : (
        <>
          {lowStockAlerts.map((item, idx) => {
            const alertId = `item-${item.id}`;
            const isRead = readAlertIds.includes(alertId);
            return (
              <Card key={alertId || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={styles.title}>
                      {item.quantity === 0 ? 'Out of Stock' : 'Low Stock'}: {item.name}
                    </Text>
                    <Text style={styles.subText}>
                      {item.quantity} {item.unit || 'Units'} available • Minimum level: {item.minStock}
                    </Text>
                  </View>
                  <Badge
                    text={isRead ? 'Read' : item.quantity === 0 ? 'Critical' : 'Warning'}
                    variant={isRead ? 'neutral' : item.quantity === 0 ? 'danger' : 'warning'}
                  />
                </View>
                {!isRead ? (
                  <Button
                    title="Mark Read"
                    size="sm"
                    variant="outline"
                    onPress={() => markAlertRead(alertId)}
                  />
                ) : null}
              </Card>
            );
          })}

          {pendingOrderAlerts.map((ord, idx) => {
            const alertId = `order-${ord.id}`;
            const isRead = readAlertIds.includes(alertId);
            return (
              <Card key={alertId || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={styles.title}>Pending PO: {ord.number}</Text>
                    <Text style={styles.subText}>
                      {ord.item} • {ord.quantity} units awaiting receipt
                    </Text>
                  </View>
                  <Badge text={isRead ? 'Read' : 'Pending'} variant={isRead ? 'neutral' : 'info'} />
                </View>
                {!isRead ? (
                  <Button
                    title="Mark Read"
                    size="sm"
                    variant="outline"
                    onPress={() => markAlertRead(alertId)}
                  />
                ) : null}
              </Card>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  topRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
