import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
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
import canteenManagerApi from '../services/canteenManagerApi';
import { badgeVariantForStatus } from '../utils/canteenManagerHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

export default function CanteenMgrCategoriesScreen() {
  const [categories, setCategories] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState('1');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const list = await canteenManagerApi.getCategories();
      setCategories(list);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Category name is required.');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        name: name.trim(),
        description: description.trim(),
        displayOrder: Number(displayOrder) || 1,
        status: 'Active',
      };
      if (editId) await canteenManagerApi.updateCategory(editId, payload);
      else await canteenManagerApi.createCategory(payload);
      setFormOpen(false);
      await loadData(false);
      Alert.alert('Saved', editId ? 'Category updated.' : 'Category added.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (cat) => {
    try {
      await canteenManagerApi.toggleCategoryStatus(cat.id);
      await loadData(false);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to toggle category status.');
    }
  };

  const handleDelete = (cat) => {
    Alert.alert('Delete Category', `Delete "${cat.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await canteenManagerApi.deleteCategory(cat.id);
            await loadData(false);
          } catch (err) {
            Alert.alert('Cannot Delete', err?.message || 'Dependent items may exist.');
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
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.topRow}>
        <Button
          title="+ Add Category"
          size="sm"
          onPress={() => {
            setEditId(null);
            setName('');
            setDescription('');
            setDisplayOrder(String(categories.length + 1));
            setFormOpen(true);
          }}
        />
      </View>

      {categories.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No food categories configured yet.</Text>
        </Card>
      ) : (
        categories.map((cat, idx) => (
          <Card key={cat.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{cat.name}</Text>
                <Text style={styles.subText}>
                  Order: #{cat.displayOrder ?? idx + 1}
                  {cat.description ? ` • ${cat.description}` : ''}
                </Text>
              </View>
              <Badge
                text={cat.status || 'Active'}
                variant={badgeVariantForStatus(cat.status || 'Active')}
              />
            </View>
            <View style={styles.btnRow}>
              <Button
                title="Edit"
                size="sm"
                variant="outline"
                onPress={() => {
                  setEditId(cat.id);
                  setName(cat.name || '');
                  setDescription(cat.description || '');
                  setDisplayOrder(String(cat.displayOrder ?? 1));
                  setFormOpen(true);
                }}
                style={styles.flexOne}
              />
              <Button
                title={cat.status === 'Active' ? 'Disable' : 'Enable'}
                size="sm"
                variant="outline"
                onPress={() => handleToggle(cat)}
                style={styles.flexOne}
              />
              <Button
                title="Delete"
                size="sm"
                variant="danger"
                onPress={() => handleDelete(cat)}
                style={styles.flexOne}
              />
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
            <Text style={styles.modalTitle}>{editId ? 'Edit Category' : 'Add Food Category'}</Text>
            <Input label="Category Name *" value={name} onChangeText={setName} />
            <Input label="Description" value={description} onChangeText={setDescription} />
            <Input
              label="Display Order"
              keyboardType="numeric"
              value={displayOrder}
              onChangeText={setDisplayOrder}
            />
            <View style={styles.btnRow}>
              <Button title="Cancel" variant="outline" onPress={() => setFormOpen(false)} style={styles.flexOne} />
              <Button title={saving ? 'Saving...' : 'Save'} onPress={handleSave} disabled={saving} style={styles.flexOne} />
            </View>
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
    gap: spacing.sm,
    ...shadows.large,
  },
  modalTitle: { ...typography.title, color: colors.text },
});
