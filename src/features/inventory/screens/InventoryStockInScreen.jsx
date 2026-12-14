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
import { useAuth } from '../../../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import inventoryApi from '../services/inventoryApi';
import {
  CONDITIONS,
  DEPARTMENTS,
  canReverseMovement,
  formatCurrencyInr,
  formatDateShort,
  inventoryBadgeVariant,
  readVal,
  todayIsoDate,
} from '../utils/inventoryHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

export default function InventoryStockInScreen() {
  const { user } = useAuth();
  const { items, suppliers, movements, profile, refreshInventory } = useInventory();

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [itemId, setItemId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [date, setDate] = useState(todayIsoDate);
  const [paymentMethod, setPaymentMethod] = useState('Online Transaction');
  const [number, setNumber] = useState('');
  const [purchaseOrder, setPurchaseOrder] = useState('');
  const [invoice, setInvoice] = useState('');
  const [department, setDepartment] = useState('Administration');
  const [location, setLocation] = useState('');
  const [condition, setCondition] = useState('New');
  const [batch, setBatch] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [remarks, setRemarks] = useState('');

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

  const itemMap = useMemo(
    () => Object.fromEntries(items.map((i) => [String(i.id), i])),
    [items]
  );

  const stockInRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movements
      .filter((m) => m.type === 'Stock In')
      .slice()
      .reverse()
      .map((m) => ({
        ...m,
        itemName: m.itemName || itemMap[String(m.itemId)]?.name || 'Item',
      }))
      .filter((m) => {
        if (!q) return true;
        return `${m.itemName} ${m.number || ''} ${m.invoice || ''} ${m.department || ''}`
          .toLowerCase()
          .includes(q);
      });
  }, [movements, itemMap, search]);

  const handleSelectItem = (id) => {
    setItemId(id);
    const it = items.find((i) => String(i.id) === String(id));
    if (it) {
      setUnitCost(String(it.unitCost ?? 0));
      setDepartment(it.department || 'Administration');
      setLocation(it.location || '');
      if (it.supplierId) setSupplierId(String(it.supplierId));
    }
  };

  const handleSubmit = async () => {
    const qtyNum = Number(quantity);
    if (!itemId || !supplierId || !qtyNum || qtyNum <= 0) {
      Alert.alert('Missing Fields', 'Item, supplier, and a positive quantity are required.');
      return;
    }
    try {
      setSaving(true);
      await inventoryApi.saveRecord('stock-in', {
        itemId,
        supplierId,
        quantity: qtyNum,
        unitCost: Number(unitCost || 0),
        date,
        paymentMethod,
        number: number.trim() || undefined,
        purchaseOrder: purchaseOrder.trim() || undefined,
        invoice: invoice.trim() || undefined,
        supplierInvoice: invoice.trim() || undefined,
        performedBy: profile?.name || user?.name || 'Inventory Manager',
        department,
        location: location.trim(),
        condition,
        batch: batch.trim(),
        expiryDate: expiryDate.trim() || null,
        remarks: remarks.trim(),
      });
      setFormOpen(false);
      setQuantity('');
      setInvoice('');
      setPurchaseOrder('');
      setRemarks('');
      await refreshInventory();
      Alert.alert('Recorded', 'Stock In movement posted to ledger.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to record Stock In.');
    } finally {
      setSaving(false);
    }
  };

  const handleReverse = (mv) => {
    Alert.alert('Reverse Movement', `Reverse Stock In ${mv.number}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reverse',
        style: 'destructive',
        onPress: async () => {
          try {
            await inventoryApi.reverseMovement(mv.id);
            await refreshInventory();
          } catch (err) {
            Alert.alert('Error', err?.message || 'Unable to reverse movement.');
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
        <Button title="+ Record Stock In" size="sm" onPress={() => setFormOpen(true)} />
      </View>

      <Input
        placeholder="Search transaction, item, invoice..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      {stockInRows.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No Stock In receipts recorded.</Text>
        </Card>
      ) : (
        stockInRows.map((mv, idx) => (
          <Card key={mv.id || idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{mv.itemName}</Text>
                <Text style={styles.subText}>
                  {readVal(mv, 'number')} • {formatDateShort(mv.date)} • Qty: +{mv.quantity}
                </Text>
                <Text style={styles.valText}>
                  Total: {formatCurrencyInr(mv.total || mv.quantity * mv.unitCost)} •{' '}
                  {readVal(mv, 'invoice', 'department')}
                </Text>
              </View>
              <Badge
                text={mv.status || 'Posted'}
                variant={inventoryBadgeVariant(mv.status || 'Posted')}
              />
            </View>
            {canReverseMovement(mv, movements) ? (
              <Button
                title="Reverse"
                size="sm"
                variant="outline"
                onPress={() => handleReverse(mv)}
              />
            ) : null}
          </Card>
        ))
      )}

      {/* Record Stock In Modal */}
      <Modal
        visible={formOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFormOpen(false)}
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
              <Text style={styles.modalTitle}>Record Stock In</Text>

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
                        onPress={() => handleSelectItem(String(i.id))}
                      >
                        <Text style={[styles.chipText, act && styles.chipTextActive]}>
                          {i.name} ({i.quantity})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>

              <Text style={styles.label}>Supplier *</Text>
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
                label="Quantity Received *"
                keyboardType="numeric"
                value={quantity}
                onChangeText={setQuantity}
              />
              <Input
                label="Unit Cost (INR) *"
                keyboardType="numeric"
                value={unitCost}
                onChangeText={setUnitCost}
              />
              <Input label="Transaction Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />

              <Text style={styles.label}>Payment Method</Text>
              <View style={styles.chipWrap}>
                {['Online Transaction', 'Cash'].map((pm) => (
                  <TouchableOpacity
                    key={pm}
                    style={[styles.chip, paymentMethod === pm && styles.chipActive]}
                    onPress={() => setPaymentMethod(pm)}
                  >
                    <Text style={[styles.chipText, paymentMethod === pm && styles.chipTextActive]}>
                      {pm}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {paymentMethod === 'Online Transaction' ? (
                <Input label="Transaction Number" value={number} onChangeText={setNumber} />
              ) : null}
              <Input label="Purchase Order No" value={purchaseOrder} onChangeText={setPurchaseOrder} />
              <Input label="Supplier Invoice No" value={invoice} onChangeText={setInvoice} />
              <Input label="Batch Number" value={batch} onChangeText={setBatch} />
              <Input label="Expiry Date (YYYY-MM-DD)" value={expiryDate} onChangeText={setExpiryDate} />

              <Text style={styles.label}>Department</Text>
              <View style={styles.chipWrap}>
                {DEPARTMENTS.map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.chip, department === d && styles.chipActive]}
                    onPress={() => setDepartment(d)}
                  >
                    <Text style={[styles.chipText, department === d && styles.chipTextActive]}>
                      {d}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Condition</Text>
              <View style={styles.chipWrap}>
                {CONDITIONS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.chip, condition === c && styles.chipActive]}
                    onPress={() => setCondition(c)}
                  >
                    <Text style={[styles.chipText, condition === c && styles.chipTextActive]}>
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input label="Storage Location" value={location} onChangeText={setLocation} />
              <Input label="Remarks" value={remarks} onChangeText={setRemarks} />

              <View style={styles.actionRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setFormOpen(false)}
                  style={styles.flexOne}
                />
                <Button
                  title={saving ? 'Saving...' : 'Post Stock In'}
                  onPress={handleSubmit}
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
    maxHeight: '86%',
    ...shadows.large,
  },
  modalScroll: { gap: spacing.sm },
  modalTitle: { ...typography.title, color: colors.text },
  label: { ...typography.caption, fontWeight: '700', color: colors.text, marginTop: 4 },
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
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
});
