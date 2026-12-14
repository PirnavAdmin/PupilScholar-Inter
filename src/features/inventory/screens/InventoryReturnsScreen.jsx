import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import { useInventory } from '../context/InventoryContext';
import inventoryApi from '../services/inventoryApi';
import { formatDateShort, inventoryBadgeVariant, readVal } from '../utils/inventoryHelpers';
import { colors, spacing, typography } from '../../../utils/theme';

export default function InventoryReturnsScreen() {
  const { movements, items, refreshInventory } = useInventory();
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

  const itemById = useMemo(
    () => Object.fromEntries(items.map((i) => [String(i.id), i])),
    [items]
  );

  const returnableRows = useMemo(
    () =>
      movements
        .filter((m) => m.returnable && m.type === 'Stock Out')
        .map((m) => {
          const isReturned = movements.some((r) => String(r.returnOf || '') === String(m.id));
          const stLabel = isReturned
            ? 'Returned'
            : String(m.status || '').toLowerCase() === 'reversed'
              ? 'Reversed'
              : 'Awaiting Return';
          return {
            ...m,
            itemName: m.itemName || itemById[String(m.itemId)]?.name || 'Item',
            isReturned,
            returnStatus: stLabel,
          };
        }),
    [movements, itemById]
  );

  const handleReturn = (row) => {
    Alert.alert('Record Return', `Confirm full return of ${row.itemName} (Qty ${row.quantity})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm Return',
        onPress: async () => {
          try {
            await inventoryApi.returnMovement(row.id);
            await refreshInventory();
            Alert.alert('Returned', 'Asset return recorded to store inventory.');
          } catch (err) {
            Alert.alert('Error', err?.message || 'Unable to record return.');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadData} colors={[colors.primary]} />
      }
    >
      {returnableRows.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No returnable stock issues tracked right now.</Text>
        </Card>
      ) : (
        returnableRows.map((row, idx) => (
          <Card key={row.id || idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{row.itemName}</Text>
                <Text style={styles.subText}>
                  Recipient: {readVal(row, 'recipient')} • Dept: {readVal(row, 'department')}
                </Text>
                <Text style={styles.subText}>
                  Qty: {row.quantity} • Due: {formatDateShort(row.expectedReturnDate)}
                </Text>
              </View>
              <Badge
                text={row.returnStatus}
                variant={inventoryBadgeVariant(row.returnStatus)}
              />
            </View>
            {!row.isReturned && String(row.status || 'Posted').toLowerCase() === 'posted' ? (
              <Button
                title="Record Return"
                size="sm"
                onPress={() => handleReturn(row)}
              />
            ) : null}
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
