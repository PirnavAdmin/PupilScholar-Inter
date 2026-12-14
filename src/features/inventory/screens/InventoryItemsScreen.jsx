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
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useInventory } from '../context/InventoryContext';
import inventoryApi from '../services/inventoryApi';
import {
  DEPARTMENTS,
  ITEM_TYPES,
  UNITS,
  formatCurrencyInr,
  formatDateShort,
  getItemStockValue,
  getStockStatus,
  inventoryBadgeVariant,
  readVal,
} from '../utils/inventoryHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

const EMPTY_FORM = {
  id: null,
  name: '',
  code: '',
  categoryId: '',
  description: '',
  unit: 'Pieces',
  type: 'Consumable',
  brand: '',
  model: '',
  sku: '',
  department: 'Administration',
  location: '',
  rack: '',
  openingQty: '0',
  minStock: '5',
  maxStock: '',
  reorderQty: '0',
  unitCost: '0',
  issueValue: '0',
  supplierId: '',
  supplierItemCode: '',
  purchaseDate: '',
  warrantyDate: '',
  status: 'Active',
  remarks: '',
};

export default function InventoryItemsScreen() {
  const { items, categories, suppliers, movements, refreshInventory } = useInventory();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const [detailItem, setDetailItem] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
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

  const catNameById = useMemo(
    () => Object.fromEntries(categories.map((c) => [String(c.id), c.name])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const st = getStockStatus(item);
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.code} ${item.brand || ''} ${item.department || ''} ${catNameById[String(item.categoryId)] || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, search, catNameById]);

  const openDetail = async (item) => {
    setDetailItem(item);
    setLedger([]);
    try {
      const rows = await inventoryApi.getItemLedger(item.id);
      setLedger(rows);
    } catch {
      setLedger([]);
    }
  };

  const openEdit = (item) => {
    setDetailItem(null);
    setForm({
      id: item.id,
      name: item.name || '',
      code: item.code || '',
      categoryId: String(item.categoryId || ''),
      description: item.description || '',
      unit: item.unit || 'Pieces',
      type: item.type || 'Consumable',
      brand: item.brand || '',
      model: item.model || '',
      sku: item.sku || '',
      department: item.department || 'Administration',
      location: item.location || '',
      rack: item.rack || '',
      openingQty: String(item.openingQty ?? 0),
      minStock: String(item.minStock ?? 0),
      maxStock: item.maxStock != null ? String(item.maxStock) : '',
      reorderQty: String(item.reorderQty ?? 0),
      unitCost: String(item.unitCost ?? 0),
      issueValue: String(item.issueValue ?? 0),
      supplierId: item.supplierId ? String(item.supplierId) : '',
      supplierItemCode: item.supplierItemCode || '',
      purchaseDate: String(item.purchaseDate || '').slice(0, 10),
      warrantyDate: String(item.warrantyDate || '').slice(0, 10),
      status: item.status || 'Active',
      remarks: item.remarks || '',
    });
    setFormOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.code.trim() || !form.categoryId) {
      Alert.alert('Required Fields', 'Item name, item code, and category are required.');
      return;
    }
    try {
      setSaving(true);
      await inventoryApi.saveRecord('items', {
        ...form,
        name: form.name.trim(),
        code: form.code.trim(),
      });
      setFormOpen(false);
      await refreshInventory();
      Alert.alert('Saved', form.id ? 'Item updated successfully.' : 'Item added to catalog.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save inventory item.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivateOrDelete = (item) => {
    const mustDeactivate =
      item.quantity > 0 || movements.some((m) => String(m.itemId) === String(item.id));
    Alert.alert(
      mustDeactivate ? 'Deactivate Item' : 'Delete Item',
      `${mustDeactivate ? 'Deactivate' : 'Delete'} "${item.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: mustDeactivate ? 'Deactivate' : 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (mustDeactivate) await inventoryApi.deactivateRecord('items', item.id);
              else await inventoryApi.deleteRecord('items', item.id);
              setDetailItem(null);
              await refreshInventory();
            } catch (err) {
              Alert.alert('Error', err?.message || 'Operation failed.');
            }
          },
        },
      ]
    );
  };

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
      <View style={styles.topRow}>
        <Button
          title="+ Add Item"
          size="sm"
          onPress={() => {
            setForm({
              ...EMPTY_FORM,
              categoryId: String(categories.find((c) => c.status === 'Active')?.id || ''),
            });
            setFormOpen(true);
          }}
        />
      </View>

      <Input
        placeholder="Search item name, code, brand, department..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      <View style={styles.chipWrap}>
        {['ALL', 'In Stock', 'Low Stock', 'Out of Stock'].map((st) => (
          <TouchableOpacity
            key={st}
            style={[styles.chip, statusFilter === st && styles.chipActive]}
            onPress={() => setStatusFilter(st)}
          >
            <Text style={[styles.chipText, statusFilter === st && styles.chipTextActive]}>
              {st === 'ALL' ? `All (${items.length})` : st}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No matching inventory items found.</Text>
        </Card>
      ) : (
        filtered.map((item, idx) => {
          const st = getStockStatus(item);
          return (
            <Card key={item.id || idx} style={styles.card} onPress={() => openDetail(item)}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{item.name}</Text>
                  <Text style={styles.subText}>
                    {item.code} • {catNameById[String(item.categoryId)] || 'Category'} •{' '}
                    {readVal(item, 'department', 'location')}
                  </Text>
                  <Text style={styles.valText}>
                    Qty: {item.quantity} {item.unit || ''} • Unit Cost: {formatCurrencyInr(item.unitCost)}
                  </Text>
                </View>
                <Badge text={st} variant={inventoryBadgeVariant(st)} />
              </View>
            </Card>
          );
        })
      )}

      {/* Item Detail & Ledger Modal */}
      <Modal
        visible={Boolean(detailItem)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailItem(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScroll}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.modalTitle}>{detailItem?.name}</Text>
                <TouchableOpacity onPress={() => setDetailItem(null)}>
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.subText}>
                Code: {detailItem?.code} • Type: {readVal(detailItem, 'type')} • Status:{' '}
                {detailItem?.status}
              </Text>
              <Text style={styles.subText}>
                Stock: {detailItem?.quantity} {detailItem?.unit} (Min {detailItem?.minStock}) • Value:{' '}
                {formatCurrencyInr(getItemStockValue(detailItem))}
              </Text>
              <Text style={styles.subText}>
                Location: {readVal(detailItem, 'location')} • Rack: {readVal(detailItem, 'rack')}
              </Text>

              <View style={styles.actionRow}>
                <Button
                  title="Edit Item"
                  size="sm"
                  onPress={() => openEdit(detailItem)}
                  style={styles.flexOne}
                />
                <Button
                  title={detailItem?.quantity > 0 ? 'Deactivate' : 'Delete'}
                  size="sm"
                  variant="danger"
                  onPress={() => handleDeactivateOrDelete(detailItem)}
                  style={styles.flexOne}
                />
              </View>

              <Text style={styles.sectionHeading}>Live Stock Ledger ({ledger.length})</Text>
              {ledger.length === 0 ? (
                <Text style={styles.emptyText}>No ledger entries yet for this item.</Text>
              ) : (
                ledger.slice(0, 12).map((row, i) => (
                  <View key={row.id || i} style={styles.ledgerRow}>
                    <View style={styles.flexOne}>
                      <Text style={styles.ledgerTitle}>
                        {row.type} • Qty {row.quantity}
                      </Text>
                      <Text style={styles.subText}>
                        {formatDateShort(row.date)} • {readVal(row, 'recipient', 'department')}
                      </Text>
                    </View>
                    <Text style={styles.valText}>Bal: {row.balance}</Text>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add / Edit Item Modal */}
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
              <Text style={styles.modalTitle}>{form.id ? 'Edit Item' : 'Add New Item'}</Text>
              <Input label="Item Name *" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
              <Input label="Item Code *" value={form.code} onChangeText={(v) => setForm({ ...form, code: v })} />

              <Text style={styles.label}>Category *</Text>
              <View style={styles.chipWrap}>
                {categories
                  .filter((c) => c.status === 'Active' || String(c.id) === String(form.categoryId))
                  .map((c) => {
                    const act = String(form.categoryId) === String(c.id);
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={[styles.chip, act && styles.chipActive]}
                        onPress={() => setForm({ ...form, categoryId: String(c.id) })}
                      >
                        <Text style={[styles.chipText, act && styles.chipTextActive]}>{c.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>

              <Text style={styles.label}>Unit of Measurement</Text>
              <View style={styles.chipWrap}>
                {UNITS.map((u) => (
                  <TouchableOpacity
                    key={u}
                    style={[styles.chip, form.unit === u && styles.chipActive]}
                    onPress={() => setForm({ ...form, unit: u })}
                  >
                    <Text style={[styles.chipText, form.unit === u && styles.chipTextActive]}>{u}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Item Type</Text>
              <View style={styles.chipWrap}>
                {ITEM_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chip, form.type === t && styles.chipActive]}
                    onPress={() => setForm({ ...form, type: t })}
                  >
                    <Text style={[styles.chipText, form.type === t && styles.chipTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Department</Text>
              <View style={styles.chipWrap}>
                {DEPARTMENTS.map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.chip, form.department === d && styles.chipActive]}
                    onPress={() => setForm({ ...form, department: d })}
                  >
                    <Text style={[styles.chipText, form.department === d && styles.chipTextActive]}>{d}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input label="Brand" value={form.brand} onChangeText={(v) => setForm({ ...form, brand: v })} />
              <Input label="Model / SKU" value={form.sku} onChangeText={(v) => setForm({ ...form, sku: v })} />
              <Input label="Storage Location" value={form.location} onChangeText={(v) => setForm({ ...form, location: v })} />
              <Input label="Rack / Shelf" value={form.rack} onChangeText={(v) => setForm({ ...form, rack: v })} />

              {!form.id ? (
                <>
                  <Input
                    label="Opening Quantity"
                    keyboardType="numeric"
                    value={form.openingQty}
                    onChangeText={(v) => setForm({ ...form, openingQty: v })}
                  />
                  <Input
                    label="Unit Cost (INR)"
                    keyboardType="numeric"
                    value={form.unitCost}
                    onChangeText={(v) => setForm({ ...form, unitCost: v })}
                  />
                </>
              ) : (
                <Text style={styles.noteText}>
                  Opening quantity & unit cost are locked on edit; use Stock In/Out for changes.
                </Text>
              )}

              <Input
                label="Minimum Stock Level *"
                keyboardType="numeric"
                value={form.minStock}
                onChangeText={(v) => setForm({ ...form, minStock: v })}
              />
              <Input
                label="Reorder Quantity"
                keyboardType="numeric"
                value={form.reorderQty}
                onChangeText={(v) => setForm({ ...form, reorderQty: v })}
              />

              <Text style={styles.label}>Preferred Supplier</Text>
              <View style={styles.chipWrap}>
                {suppliers
                  .filter((s) => s.status === 'Active')
                  .map((s) => {
                    const act = String(form.supplierId) === String(s.id);
                    return (
                      <TouchableOpacity
                        key={s.id}
                        style={[styles.chip, act && styles.chipActive]}
                        onPress={() => setForm({ ...form, supplierId: act ? '' : String(s.id) })}
                      >
                        <Text style={[styles.chipText, act && styles.chipTextActive]}>{s.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>

              <Input label="Remarks" value={form.remarks} onChangeText={(v) => setForm({ ...form, remarks: v })} />

              <View style={styles.actionRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setFormOpen(false)}
                  style={styles.flexOne}
                />
                <Button
                  title={saving ? 'Saving...' : 'Save Item'}
                  onPress={handleSave}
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
  card: { padding: 14 },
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
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  sectionHeading: { ...typography.subtitle, color: colors.text, marginTop: 8 },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  ledgerTitle: { ...typography.body, fontSize: 13, fontWeight: '600' },
  label: { ...typography.caption, fontWeight: '700', color: colors.text, marginTop: 4 },
  noteText: { ...typography.caption, color: colors.warning, fontStyle: 'italic' },
});
