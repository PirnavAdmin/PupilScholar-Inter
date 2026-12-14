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
import { useCanteenManager } from '../context/CanteenManagerContext';
import canteenManagerApi from '../services/canteenManagerApi';
import {
  FOOD_TYPES,
  badgeVariantForStatus,
  formatCurrencyInr,
  readVal,
} from '../utils/canteenManagerHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

const EMPTY_MENU = {
  id: null,
  name: '',
  code: '',
  description: '',
  categoryId: '',
  outletId: '',
  foodType: 'Veg',
  price: '',
  discountPercent: '0',
  dailyCapacity: '100',
  servingSize: '1 Serving',
  prepTime: '10-15 min',
  status: 'Active',
};

export default function CanteenMgrMenuScreen() {
  const { outlets, selectedOutletId } = useCanteenManager();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [dietFilter, setDietFilter] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_MENU);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const [mRes, cRes] = await Promise.allSettled([
        canteenManagerApi.getMenuItems(),
        canteenManagerApi.getCategories(),
      ]);
      if (mRes.status === 'fulfilled') setItems(mRes.value);
      if (cRes.status === 'fulfilled') setCategories(cRes.value);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (
        selectedOutletId !== 'ALL' &&
        String(it.outletId ?? it.canteenId ?? '') !== String(selectedOutletId)
      ) {
        return false;
      }
      if (dietFilter !== 'ALL' && String(it.foodType || '') !== dietFilter) return false;
      if (q) {
        const hay = `${it.name || ''} ${it.code || ''} ${it.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedOutletId, dietFilter, search]);

  const handleResetCapacity = () => {
    Alert.alert('Reset Daily Capacity', 'Reset remaining daily capacity for all menu items?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        onPress: async () => {
          try {
            await canteenManagerApi.resetDailyCapacity(true);
            await loadData(false);
            Alert.alert('Done', 'Daily capacity reset.');
          } catch (err) {
            Alert.alert('Error', err?.message || 'Unable to reset capacity.');
          }
        },
      },
    ]);
  };

  const handleToggleStatus = async (it) => {
    try {
      await canteenManagerApi.toggleMenuStatus(it.id);
      await loadData(false);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to toggle status.');
    }
  };

  const handleTogglePublish = async (it) => {
    try {
      await canteenManagerApi.toggleMenuPublish(it.id);
      await loadData(false);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to toggle publish state.');
    }
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.price || Number(form.price) <= 0) {
      Alert.alert('Required Fields', 'Dish name and positive price are required.');
      return;
    }
    try {
      setSaving(true);
      const catObj = categories.find((c) => String(c.id) === String(form.categoryId));
      const payload = {
        name: form.name.trim(),
        code: form.code.trim() || undefined,
        description: form.description.trim(),
        categoryId: Number(form.categoryId || categories[0]?.id || 1),
        category: catObj?.name || 'General',
        outletId: Number(form.outletId || outlets[0]?.id || 1),
        foodType: form.foodType,
        price: Number(form.price),
        discountPercent: Number(form.discountPercent || 0),
        dailyCapacity: Number(form.dailyCapacity || 100),
        servingSize: form.servingSize.trim() || '1 Serving',
        prepTime: form.prepTime.trim() || '10-15 min',
        status: form.status || 'Active',
      };
      if (form.id) await canteenManagerApi.updateMenuItem(form.id, payload);
      else await canteenManagerApi.createMenuItem(payload);
      setFormOpen(false);
      await loadData(false);
      Alert.alert('Saved', form.id ? 'Menu item updated.' : 'Menu item created.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save menu item.');
    } finally {
      setSaving(false);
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
      <View style={styles.topRow}>
        <Button
          title="Reset Capacity"
          size="sm"
          variant="outline"
          onPress={handleResetCapacity}
        />
        <Button
          title="+ Add Dish"
          size="sm"
          onPress={() => {
            setForm({
              ...EMPTY_MENU,
              categoryId: String(categories[0]?.id || ''),
              outletId: String(
                selectedOutletId !== 'ALL' ? selectedOutletId : outlets[0]?.id || ''
              ),
            });
            setFormOpen(true);
          }}
        />
      </View>

      <Input
        placeholder="Search menu name, code, category..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      <View style={styles.chipWrap}>
        {['ALL', ...FOOD_TYPES].map((ft) => (
          <TouchableOpacity
            key={ft}
            style={[styles.chip, dietFilter === ft && styles.chipActive]}
            onPress={() => setDietFilter(ft)}
          >
            <Text style={[styles.chipText, dietFilter === ft && styles.chipTextActive]}>
              {ft === 'ALL' ? `All (${items.length})` : ft}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No menu items match your filters.</Text>
        </Card>
      ) : (
        filtered.map((it, idx) => (
          <Card key={it.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{it.name}</Text>
                <Text style={styles.subText}>
                  {readVal(it, 'foodType')} • {readVal(it, 'category')} •{' '}
                  {readVal(it, 'outletName')}
                </Text>
                <Text style={styles.priceText}>
                  {formatCurrencyInr(it.price)} • Cap:{' '}
                  {it.remainingCapacity ?? it.dailyCapacity ?? '--'}/{it.dailyCapacity ?? '--'}
                </Text>
              </View>
              <View style={styles.badgeCol}>
                <Badge text={it.status || 'Active'} variant={badgeVariantForStatus(it.status)} />
                <Badge
                  text={it.isPublished !== false ? 'Published' : 'Hidden'}
                  variant={it.isPublished !== false ? 'info' : 'warning'}
                />
              </View>
            </View>

            <View style={styles.actionWrap}>
              <Button
                title="Edit"
                size="sm"
                variant="outline"
                onPress={() => {
                  setForm({
                    id: it.id,
                    name: it.name || '',
                    code: it.code || '',
                    description: it.description || '',
                    categoryId: String(it.categoryId || ''),
                    outletId: String(it.outletId || ''),
                    foodType: it.foodType || 'Veg',
                    price: String(it.price || ''),
                    discountPercent: String(it.discountPercent ?? 0),
                    dailyCapacity: String(it.dailyCapacity ?? 100),
                    servingSize: it.servingSize || '1 Serving',
                    prepTime: it.prepTime || '10-15 min',
                    status: it.status || 'Active',
                  });
                  setFormOpen(true);
                }}
              />
              <Button
                title={it.status === 'Active' ? 'Deactivate' : 'Activate'}
                size="sm"
                variant="outline"
                onPress={() => handleToggleStatus(it)}
              />
              <Button
                title={it.isPublished !== false ? 'Unpublish' : 'Publish'}
                size="sm"
                variant="outline"
                onPress={() => handleTogglePublish(it)}
              />
            </View>
          </Card>
        ))
      )}

      {/* Add / Edit Dish Modal */}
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
              <Text style={styles.modalTitle}>{form.id ? 'Edit Dish' : 'Add Menu Item'}</Text>
              <Input label="Dish Name *" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
              <Input label="Item Code" value={form.code} onChangeText={(v) => setForm({ ...form, code: v })} />
              <Input label="Description" value={form.description} onChangeText={(v) => setForm({ ...form, description: v })} />

              <Text style={styles.label}>Outlet</Text>
              <View style={styles.chipWrap}>
                {outlets.map((o) => {
                  const act = String(form.outletId) === String(o.id);
                  return (
                    <TouchableOpacity
                      key={o.id}
                      style={[styles.chip, act && styles.chipActive]}
                      onPress={() => setForm({ ...form, outletId: String(o.id) })}
                    >
                      <Text style={[styles.chipText, act && styles.chipTextActive]}>{o.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.label}>Food Category</Text>
              <View style={styles.chipWrap}>
                {categories.map((c) => {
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

              <Text style={styles.label}>Food Type</Text>
              <View style={styles.chipWrap}>
                {FOOD_TYPES.map((ft) => (
                  <TouchableOpacity
                    key={ft}
                    style={[styles.chip, form.foodType === ft && styles.chipActive]}
                    onPress={() => setForm({ ...form, foodType: ft })}
                  >
                    <Text style={[styles.chipText, form.foodType === ft && styles.chipTextActive]}>
                      {ft}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="Price (INR) *"
                keyboardType="numeric"
                value={form.price}
                onChangeText={(v) => setForm({ ...form, price: v })}
              />
              <Input
                label="Daily Capacity"
                keyboardType="numeric"
                value={form.dailyCapacity}
                onChangeText={(v) => setForm({ ...form, dailyCapacity: v })}
              />
              <Input
                label="Serving Size"
                value={form.servingSize}
                onChangeText={(v) => setForm({ ...form, servingSize: v })}
              />
              <Input
                label="Prep Time"
                value={form.prepTime}
                onChangeText={(v) => setForm({ ...form, prepTime: v })}
              />

              <View style={styles.btnRow}>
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
  badgeCol: { gap: 4, alignItems: 'flex-end' },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  priceText: { fontSize: 13, fontWeight: '800', color: colors.primary, marginTop: 4 },
  actionWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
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
