import React, { useCallback, useState } from 'react';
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
  INVENTORY_CATEGORIES,
  INVENTORY_UNITS,
  badgeVariantForStatus,
  formatCurrencyInr,
  formatDateShort,
  readVal,
} from '../utils/canteenManagerHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

export default function CanteenMgrInventoryScreen() {
  const { outlets, selectedOutletId } = useCanteenManager();
  const [subTab, setSubTab] = useState('items'); // 'items' | 'ledger' | 'requests' | 'pos' | 'suppliers'
  const [items, setItems] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [requests, setRequests] = useState([]);
  const [pos, setPos] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // Add Item Modal
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [ingName, setIngName] = useState('');
  const [ingCat, setIngCat] = useState('Groceries');
  const [ingUnit, setIngUnit] = useState('kg');
  const [ingQty, setIngQty] = useState('');
  const [ingReorder, setIngReorder] = useState('10');
  const [ingCost, setIngCost] = useState('');

  // Movement Modal
  const [movOpen, setMovOpen] = useState(false);
  const [movItemId, setMovItemId] = useState('');
  const [movType, setMovType] = useState('Stock In');
  const [movQty, setMovQty] = useState('');
  const [movReason, setMovReason] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const [iRes, lRes, rRes, poRes, sRes] = await Promise.allSettled([
        canteenManagerApi.getInventoryItems(),
        canteenManagerApi.getInventoryLedger(),
        canteenManagerApi.getStockRequests(),
        canteenManagerApi.getPurchaseOrders(),
        canteenManagerApi.getSuppliers(),
      ]);
      if (iRes.status === 'fulfilled') setItems(iRes.value);
      if (lRes.status === 'fulfilled') setLedger(lRes.value);
      if (rRes.status === 'fulfilled') setRequests(rRes.value);
      if (poRes.status === 'fulfilled') setPos(poRes.value);
      if (sRes.status === 'fulfilled') setSuppliers(sRes.value);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleAddItem = async () => {
    if (!ingName.trim()) {
      Alert.alert('Required', 'Ingredient name is required.');
      return;
    }
    try {
      setBusy(true);
      await canteenManagerApi.createInventoryItem({
        ingredientName: ingName.trim(),
        category: ingCat,
        unit: ingUnit,
        availableQuantity: Number(ingQty || 0),
        reorderLevel: Number(ingReorder || 10),
        costPerUnit: Number(ingCost || 0),
        outletId: Number(selectedOutletId !== 'ALL' ? selectedOutletId : outlets[0]?.id || 1),
      });
      setAddItemOpen(false);
      setIngName('');
      setIngQty('');
      setIngCost('');
      await loadData(false);
      Alert.alert('Saved', 'Ingredient added to Canteen Inventory.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to add item.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecordMovement = async () => {
    if (!movItemId || !movQty || Number(movQty) <= 0 || !movReason.trim()) {
      Alert.alert('Required', 'Select item, positive quantity, and reason.');
      return;
    }
    try {
      setBusy(true);
      await canteenManagerApi.recordStockMovement({
        ingredientId: movItemId,
        movementType: movType,
        quantity: Number(movQty),
        reason: movReason.trim(),
      });
      setMovOpen(false);
      setMovQty('');
      setMovReason('');
      await loadData(false);
      Alert.alert('Posted', `${movType} recorded.`);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Movement failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.chipWrap}>
        {[
          { key: 'items', label: `Stock (${items.length})` },
          { key: 'ledger', label: `Ledger (${ledger.length})` },
          { key: 'requests', label: `Requests (${requests.length})` },
          { key: 'pos', label: `POs (${pos.length})` },
          { key: 'suppliers', label: `Suppliers (${suppliers.length})` },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.chip, subTab === tab.key && styles.chipActive]}
            onPress={() => setSubTab(tab.key)}
          >
            <Text style={[styles.chipText, subTab === tab.key && styles.chipTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {subTab === 'items' ? (
        <>
          <View style={styles.topRow}>
            <Button title="+ Movement" size="sm" variant="outline" onPress={() => setMovOpen(true)} />
            <Button title="+ Add Stock Item" size="sm" onPress={() => setAddItemOpen(true)} />
          </View>
          {items.length === 0 ? (
            <Card style={styles.card}>
              <Text style={styles.emptyText}>No canteen ingredients found.</Text>
            </Card>
          ) : (
            items.map((it, idx) => (
              <Card key={it.id ?? idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={styles.title}>{readVal(it, 'ingredientName', 'name')}</Text>
                    <Text style={styles.subText}>
                      {readVal(it, 'category')} • Qty: {it.availableQuantity ?? it.quantity ?? 0}{' '}
                      {it.unit || ''} (Reorder: {it.reorderLevel ?? 10})
                    </Text>
                    <Text style={styles.valText}>
                      {formatCurrencyInr(it.costPerUnit ?? 0)} / {it.unit || 'unit'}
                    </Text>
                  </View>
                  <Badge text={it.status || 'In Stock'} variant={badgeVariantForStatus(it.status)} />
                </View>
              </Card>
            ))
          )}
        </>
      ) : subTab === 'ledger' ? (
        ledger.length === 0 ? (
          <Card style={styles.card}>
            <Text style={styles.emptyText}>No stock movement entries found.</Text>
          </Card>
        ) : (
          ledger.slice(0, 30).map((row, idx) => (
            <Card key={row.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(row, 'ingredientName', 'itemName')}</Text>
                  <Text style={styles.subText}>
                    Qty: {row.quantity} • {readVal(row, 'reason')} •{' '}
                    {formatDateShort(row.createdAt || row.movementDate)}
                  </Text>
                </View>
                <Badge text={readVal(row, 'movementType')} variant={badgeVariantForStatus(row.movementType)} />
              </View>
            </Card>
          ))
        )
      ) : subTab === 'requests' ? (
        requests.length === 0 ? (
          <Card style={styles.card}>
            <Text style={styles.emptyText}>No kitchen stock requests pending.</Text>
          </Card>
        ) : (
          requests.map((req, idx) => (
            <Card key={req.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(req, 'ingredientName', 'itemName')}</Text>
                  <Text style={styles.subText}>
                    Qty: {req.requestedQuantity ?? req.quantity} {req.unit || ''} •{' '}
                    {readVal(req, 'outletName')}
                  </Text>
                </View>
                <Badge text={req.status || 'Pending'} variant={badgeVariantForStatus(req.status)} />
              </View>
              <View style={styles.btnRow}>
                <Button
                  title="Fulfill"
                  size="sm"
                  onPress={async () => {
                    await canteenManagerApi.fulfillStockRequest(req.id);
                    await loadData(false);
                  }}
                  style={styles.flexOne}
                />
                <Button
                  title="Reject"
                  size="sm"
                  variant="danger"
                  onPress={async () => {
                    await canteenManagerApi.rejectStockRequest(req.id);
                    await loadData(false);
                  }}
                  style={styles.flexOne}
                />
              </View>
            </Card>
          ))
        )
      ) : subTab === 'pos' ? (
        pos.length === 0 ? (
          <Card style={styles.card}>
            <Text style={styles.emptyText}>No purchase orders recorded.</Text>
          </Card>
        ) : (
          pos.map((p, idx) => (
            <Card key={p.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>PO #{p.poNumber || p.id}</Text>
                  <Text style={styles.subText}>
                    Supplier: {readVal(p, 'supplierName')} • {formatCurrencyInr(p.totalAmount)}
                  </Text>
                </View>
                <Badge text={p.status || 'Pending'} variant={badgeVariantForStatus(p.status)} />
              </View>
            </Card>
          ))
        )
      ) : suppliers.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No ingredient suppliers found.</Text>
        </Card>
      ) : (
        suppliers.map((s, idx) => (
          <Card key={s.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{s.name}</Text>
                <Text style={styles.subText}>
                  {readVal(s, 'contactPerson')} • {readVal(s, 'phone')}
                </Text>
              </View>
              <Badge text={s.status || 'Active'} variant={badgeVariantForStatus(s.status)} />
            </View>
          </Card>
        ))
      )}

      {/* Add Ingredient Modal */}
      <Modal
        visible={addItemOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAddItemOpen(false)}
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
              <Text style={styles.modalTitle}>Add Kitchen Ingredient</Text>
              <Input label="Ingredient Name *" value={ingName} onChangeText={setIngName} />

              <Text style={styles.label}>Category</Text>
              <View style={styles.chipWrap}>
                {INVENTORY_CATEGORIES.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.chip, ingCat === c && styles.chipActive]}
                    onPress={() => setIngCat(c)}
                  >
                    <Text style={[styles.chipText, ingCat === c && styles.chipTextActive]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Unit</Text>
              <View style={styles.chipWrap}>
                {INVENTORY_UNITS.map((u) => (
                  <TouchableOpacity
                    key={u}
                    style={[styles.chip, ingUnit === u && styles.chipActive]}
                    onPress={() => setIngUnit(u)}
                  >
                    <Text style={[styles.chipText, ingUnit === u && styles.chipTextActive]}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input label="Available Qty" keyboardType="numeric" value={ingQty} onChangeText={setIngQty} />
              <Input label="Reorder Level" keyboardType="numeric" value={ingReorder} onChangeText={setIngReorder} />
              <Input label="Cost per Unit (INR)" keyboardType="numeric" value={ingCost} onChangeText={setIngCost} />

              <View style={styles.btnRow}>
                <Button title="Cancel" variant="outline" onPress={() => setAddItemOpen(false)} style={styles.flexOne} />
                <Button title={busy ? 'Saving...' : 'Save Item'} onPress={handleAddItem} disabled={busy} style={styles.flexOne} />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Stock Movement Modal */}
      <Modal
        visible={movOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setMovOpen(false)}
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
              <Text style={styles.modalTitle}>Record Stock Movement</Text>

              <Text style={styles.label}>Movement Type</Text>
              <View style={styles.chipWrap}>
                {['Stock In', 'Stock Out', 'Wastage', 'Adjustment'].map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chip, movType === t && styles.chipActive]}
                    onPress={() => setMovType(t)}
                  >
                    <Text style={[styles.chipText, movType === t && styles.chipTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Select Item *</Text>
              <View style={styles.chipWrap}>
                {items.map((it) => {
                  const act = String(movItemId) === String(it.id);
                  return (
                    <TouchableOpacity
                      key={it.id}
                      style={[styles.chip, act && styles.chipActive]}
                      onPress={() => setMovItemId(String(it.id))}
                    >
                      <Text style={[styles.chipText, act && styles.chipTextActive]}>
                        {it.ingredientName || it.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input label="Quantity *" keyboardType="numeric" value={movQty} onChangeText={setMovQty} />
              <Input label="Reason *" value={movReason} onChangeText={setMovReason} />

              <View style={styles.btnRow}>
                <Button title="Cancel" variant="outline" onPress={() => setMovOpen(false)} style={styles.flexOne} />
                <Button title={busy ? 'Saving...' : 'Post Movement'} onPress={handleRecordMovement} disabled={busy} style={styles.flexOne} />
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
  topRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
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
    maxHeight: '86%',
    ...shadows.large,
  },
  modalScroll: { gap: spacing.sm },
  modalTitle: { ...typography.title, color: colors.text },
  label: { ...typography.caption, fontWeight: '700', color: colors.text, marginTop: 4 },
});
