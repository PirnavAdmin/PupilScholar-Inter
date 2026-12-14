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
import { DEPARTMENTS, inventoryBadgeVariant, readVal } from '../utils/inventoryHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

const EMPTY_CAT = {
  id: null,
  name: '',
  code: '',
  description: '',
  department: 'Administration',
  status: 'Active',
};

export default function InventoryCategoriesScreen() {
  const { categories, refreshInventory } = useInventory();
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_CAT);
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
    return categories.filter((c) => {
      if (!q) return true;
      return `${c.name} ${c.code} ${c.department || ''}`.toLowerCase().includes(q);
    });
  }, [categories, search]);

  const handleSave = async () => {
    if (!form.name.trim() || !form.code.trim()) {
      Alert.alert('Required Fields', 'Category name and code are required.');
      return;
    }
    try {
      setSaving(true);
      await inventoryApi.saveRecord('categories', {
        ...form,
        name: form.name.trim(),
        code: form.code.trim(),
      });
      setFormOpen(false);
      await refreshInventory();
      Alert.alert('Saved', form.id ? 'Category updated.' : 'Category created.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = (cat) => {
    Alert.alert('Deactivate Category', `Deactivate "${cat.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Deactivate',
        style: 'destructive',
        onPress: async () => {
          try {
            await inventoryApi.deactivateRecord('categories', cat.id);
            await refreshInventory();
          } catch (err) {
            Alert.alert('Error', err?.message || 'Action failed.');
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
          title="+ Add Category"
          size="sm"
          onPress={() => {
            setForm(EMPTY_CAT);
            setFormOpen(true);
          }}
        />
      </View>

      <Input
        placeholder="Search category name, code, department..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      {filtered.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No categories found.</Text>
        </Card>
      ) : (
        filtered.map((cat, idx) => (
          <Card key={cat.id || idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{cat.name}</Text>
                <Text style={styles.subText}>
                  Code: {readVal(cat, 'code')} • Dept: {readVal(cat, 'department')}
                </Text>
                {cat.description ? <Text style={styles.subText}>{cat.description}</Text> : null}
              </View>
              <Badge text={cat.status || 'Active'} variant={inventoryBadgeVariant(cat.status)} />
            </View>
            <View style={styles.actionRow}>
              <Button
                title="Edit"
                size="sm"
                variant="outline"
                onPress={() => {
                  setForm({
                    id: cat.id,
                    name: cat.name || '',
                    code: cat.code || '',
                    description: cat.description || '',
                    department: cat.department || 'Administration',
                    status: cat.status || 'Active',
                  });
                  setFormOpen(true);
                }}
                style={styles.flexOne}
              />
              {cat.status === 'Active' ? (
                <Button
                  title="Deactivate"
                  size="sm"
                  variant="danger"
                  onPress={() => handleDeactivate(cat)}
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
              <Text style={styles.modalTitle}>{form.id ? 'Edit Category' : 'Add Category'}</Text>
              <Input label="Category Name *" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
              <Input label="Category Code *" value={form.code} onChangeText={(v) => setForm({ ...form, code: v })} />
              <Input label="Description" value={form.description} onChangeText={(v) => setForm({ ...form, description: v })} />

              <Text style={styles.label}>Responsible Department</Text>
              <View style={styles.chipWrap}>
                {DEPARTMENTS.map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.chip, form.department === d && styles.chipActive]}
                    onPress={() => setForm({ ...form, department: d })}
                  >
                    <Text style={[styles.chipText, form.department === d && styles.chipTextActive]}>
                      {d}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.actionRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setFormOpen(false)}
                  style={styles.flexOne}
                />
                <Button
                  title={saving ? 'Saving...' : 'Save Category'}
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
    maxHeight: '85%',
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
