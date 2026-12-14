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
import { useInventory } from '../context/InventoryContext';
import inventoryApi from '../services/inventoryApi';
import {
  formatCurrencyInr,
  formatDateShort,
  inventoryBadgeVariant,
  readVal,
} from '../utils/inventoryHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

export default function InventoryOrdersScreen() {
  const { orders, items, suppliers, refreshInventory } = useInventory();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const [open, setOpen] = useState(false);
  const [itemId, setItemId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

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

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return orders;
    return orders.filter(
      (o) => String(o.status || '').toLowerCase() === statusFilter.toLowerCase()
    );
  }, [orders, statusFilter]);

  const handleCreateOrder = async () => {
    const qtyNum = Number(quantity);
    if (!itemId || !supplierId || !qtyNum || qtyNum <= 0) {
      Alert.alert('Required Fields', 'Select an item, supplier, and enter a positive quantity.');
      return;
    }
    try {
      setSaving(true);
      await inventoryApi.saveRecord('orders', {
        itemId: Number(itemId),
        supplierId: Number(supplierId),
        quantity: qtyNum,
        remarks: remarks.trim() || null,
      });
      setOpen(false);
      setQuantity('');
      setRemarks('');
      await refreshInventory();
      Alert.alert('Created', 'Purchase order created.');
    } catch (err) {
      Alert.alert('Order Failed', err?.message || 'Unable to create purchase order.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelOrder = (order) => {
    Alert.alert('Cancel Order', `Cancel Purchase Order ${order.number}?`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Order',
        style: 'destructive',
        onPress: async () => {
          try {
            await inventoryApi.cancelOrder(order.id);
            await refreshInventory();
          } catch (err) {
            Alert.alert('Error', err?.message || 'Unable to cancel order.');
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
      <View style={styles.topRow}>
        <Button title="+ New Order" size="sm" onPress={() => setOpen(true)} />
      </View>

      <View style={styles.chipWrap}>
        {['ALL', 'Pending', 'Received', 'Cancelled'].map((st) => (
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
          <Text style={styles.emptyText}>No purchase orders match this filter.</Text>
        </Card>
      ) : (
        filtered.map((ord, idx) => (
          <Card key={ord.id || idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(ord, 'number')}</Text>
                <Text style={styles.subText}>
                  {readVal(ord, 'item')} • Qty: {ord.quantity}
                </Text>
                <Text style={styles.subText}>
                  Supplier: {readVal(ord, 'supplier')} • {formatDateShort(ord.orderDate)}
                </Text>
                {ord.totalAmount > 0 ? (
                  <Text style={styles.valText}>{formatCurrencyInr(ord.totalAmount)}</Text>
                ) : null}
              </View>
              <Badge text={ord.status || 'Pending'} variant={inventoryBadgeVariant(ord.status)} />
            </View>
            {String(ord.status || '').toLowerCase() === 'pending' ? (
              <Button
                title="Cancel Order"
                size="sm"
                variant="danger"
                onPress={() => handleCancelOrder(ord)}
              />
            ) : null}
          </Card>
        ))
      )}

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScroll}
            >
              <Text style={styles.modalTitle}>New Purchase Order</Text>

              <Text style={styles.label}>Select Item *</Text>
              <View style={styles.chipWrap}>
                {items
                  .filter((i) => i.status === 'Active')
                  .map((i) => {
                    const act = String(itemId) === String(i.id);
                    return (
                      <TouchableOpacity
                        key={i.id}
                        style={[styles.chip, act && styles.chipActive]}
                        onPress={() => setItemId(String(i.id))}
                      >
                        <Text style={[styles.chipText, act && styles.chipTextActive]}>{i.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>

              <Text style={styles.label}>Select Supplier *</Text>
              <View style={styles.chipWrap}>
                {suppliers
                  .filter((s) => s.status === 'Active')
                  .map((s) => {
                    const act = String(supplierId) === String(s.id);
                    return (
                      <TouchableOpacity
                        key={s.id}
                        style={[styles.chip, act && styles.chipActive]}
                        onPress={() => setSupplierId(String(s.id))}
                      >
                        <Text style={[styles.chipText, act && styles.chipTextActive]}>{s.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>

              <Input
                label="Quantity *"
                keyboardType="numeric"
                placeholder="e.g. 25"
                value={quantity}
                onChangeText={setQuantity}
              />
              <Input
                label="Remarks (Optional)"
                placeholder="Delivery notes"
                value={remarks}
                onChangeText={setRemarks}
              />

              <View style={styles.actionRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setOpen(false)}
                  style={styles.flexOne}
                />
                <Button
                  title={saving ? 'Submitting...' : 'Create Order'}
                  onPress={handleCreateOrder}
                  disabled={saving}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  topRow: { flexDirection: 'row', justifyContent: 'flex-end' },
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
  valText: { fontSize: 12, fontWeight: '700', color: colors.primary, marginTop: 4 },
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
    maxHeight: '85%',
    ...shadows.large,
  },
  modalScroll: { gap: spacing.sm },
  modalTitle: { ...typography.title, color: colors.text },
  label: { ...typography.caption, fontWeight: '700', color: colors.text, marginTop: 4 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
});
