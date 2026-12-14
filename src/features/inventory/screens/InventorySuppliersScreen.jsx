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
import { inventoryBadgeVariant, readVal } from '../utils/inventoryHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

const EMPTY_SUPPLIER = {
  id: null,
  name: '',
  code: '',
  contact: '',
  phone: '',
  alternatePhone: '',
  email: '',
  gstin: '',
  pan: '',
  address1: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  paymentTerms: '',
  bank: '',
  accountHolder: '',
  accountNumber: '',
  ifsc: '',
  notes: '',
  status: 'Active',
  categoryIds: [],
};

export default function InventorySuppliersScreen() {
  const { suppliers, categories, refreshInventory } = useInventory();
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_SUPPLIER);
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
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (!q) return true;
      return `${s.name} ${s.code} ${s.contact || ''} ${s.phone || ''}`.toLowerCase().includes(q);
    });
  }, [suppliers, search]);

  const openEdit = (sup) => {
    setForm({
      id: sup.id,
      name: sup.name || '',
      code: sup.code || '',
      contact: sup.contact || '',
      phone: sup.phone || '',
      alternatePhone: sup.alternatePhone || '',
      email: sup.email || '',
      gstin: sup.gstin || '',
      pan: sup.pan || '',
      address1: sup.address1 || '',
      city: sup.city || '',
      state: sup.state || '',
      postalCode: sup.postalCode || '',
      country: sup.country || 'India',
      paymentTerms: sup.paymentTerms || '',
      bank: sup.bankName || sup.bank || '',
      accountHolder: sup.accountHolder || '',
      accountNumber: sup.accountNumber || '',
      ifsc: sup.ifsc || '',
      notes: sup.notes || '',
      status: sup.status || 'Active',
      categoryIds: Array.isArray(sup.categoryIds) ? sup.categoryIds.map(String) : [],
    });
    setFormOpen(true);
  };

  const toggleCategory = (catId) => {
    const idStr = String(catId);
    setForm((prev) => ({
      ...prev,
      categoryIds: prev.categoryIds.includes(idStr)
        ? prev.categoryIds.filter((x) => x !== idStr)
        : [...prev.categoryIds, idStr],
    }));
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.code.trim() || !form.contact.trim() || !form.phone.trim()) {
      Alert.alert('Required Fields', 'Supplier name, code, contact person, and phone are required.');
      return;
    }
    try {
      setSaving(true);
      await inventoryApi.saveRecord('suppliers', {
        ...form,
        bankName: form.bank || undefined,
      });
      setFormOpen(false);
      await refreshInventory();
      Alert.alert('Saved', form.id ? 'Supplier updated.' : 'Supplier added.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save supplier.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = (sup) => {
    Alert.alert('Deactivate Supplier', `Deactivate "${sup.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Deactivate',
        style: 'destructive',
        onPress: async () => {
          try {
            await inventoryApi.deactivateRecord('suppliers', sup.id);
            await refreshInventory();
          } catch (err) {
            Alert.alert('Error', err?.message || 'Unable to deactivate supplier.');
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
        <Button
          title="+ Add Supplier"
          size="sm"
          onPress={() => {
            setForm(EMPTY_SUPPLIER);
            setFormOpen(true);
          }}
        />
      </View>

      <Input
        placeholder="Search supplier name, code, contact..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      {filtered.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No suppliers configured yet.</Text>
        </Card>
      ) : (
        filtered.map((sup, idx) => (
          <Card key={sup.id || idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{sup.name}</Text>
                <Text style={styles.subText}>
                  Code: {readVal(sup, 'code')} • Contact: {readVal(sup, 'contact')}
                </Text>
                <Text style={styles.subText}>
                  {readVal(sup, 'phone')} • {readVal(sup, 'email')}
                </Text>
              </View>
              <Badge text={sup.status || 'Active'} variant={inventoryBadgeVariant(sup.status)} />
            </View>
            <View style={styles.actionRow}>
              <Button
                title="Edit"
                size="sm"
                variant="outline"
                onPress={() => openEdit(sup)}
                style={styles.flexOne}
              />
              {sup.status === 'Active' ? (
                <Button
                  title="Deactivate"
                  size="sm"
                  variant="danger"
                  onPress={() => handleDeactivate(sup)}
                  style={styles.flexOne}
                />
              ) : null}
            </View>
          </Card>
        ))
      )}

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
              <Text style={styles.modalTitle}>{form.id ? 'Edit Supplier' : 'Add Supplier'}</Text>
              <Input label="Supplier Name *" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
              <Input label="Supplier Code *" value={form.code} onChangeText={(v) => setForm({ ...form, code: v })} />
              <Input label="Contact Person *" value={form.contact} onChangeText={(v) => setForm({ ...form, contact: v })} />
              <Input label="Phone *" keyboardType="phone-pad" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} />
              <Input label="Email" keyboardType="email-address" value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} />
              <Input label="GSTIN" value={form.gstin} onChangeText={(v) => setForm({ ...form, gstin: v })} />
              <Input label="City" value={form.city} onChangeText={(v) => setForm({ ...form, city: v })} />
              <Input label="Payment Terms" value={form.paymentTerms} onChangeText={(v) => setForm({ ...form, paymentTerms: v })} />

              <Text style={styles.label}>Supplied Categories</Text>
              <View style={styles.chipWrap}>
                {categories
                  .filter((c) => c.status === 'Active')
                  .map((c) => {
                    const act = form.categoryIds.includes(String(c.id));
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={[styles.chip, act && styles.chipActive]}
                        onPress={() => toggleCategory(c.id)}
                      >
                        <Text style={[styles.chipText, act && styles.chipTextActive]}>{c.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>

              <Input label="Bank Name (Optional)" value={form.bank} onChangeText={(v) => setForm({ ...form, bank: v })} />
              <Input label="Account Number (Optional)" value={form.accountNumber} onChangeText={(v) => setForm({ ...form, accountNumber: v })} />
              <Input label="IFSC Code (Optional)" value={form.ifsc} onChangeText={(v) => setForm({ ...form, ifsc: v })} />

              <View style={styles.actionRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setFormOpen(false)}
                  style={styles.flexOne}
                />
                <Button
                  title={saving ? 'Saving...' : 'Save Supplier'}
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
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textMuted },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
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
});
