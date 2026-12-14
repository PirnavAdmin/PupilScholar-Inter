import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Modal,
  Switch,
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
import { badgeVariantForStatus, readVal } from '../utils/canteenManagerHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

const EMPTY_OUTLET = {
  id: null,
  code: '',
  name: '',
  location: 'Main Campus',
  openingTime: '08:00',
  closingTime: '16:30',
  contactPhone: '',
  contactEmail: '',
  fssaiLicenseNumber: '',
  assignedChef: '',
  assignedCashier: '',
  isOrderAcceptanceEnabled: true,
};

export default function CanteenMgrOutletsScreen() {
  const { outlets, refreshOutlets } = useCanteenManager();
  const [refreshing, setRefreshing] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_OUTLET);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setRefreshing(true);
    await refreshOutlets();
    setRefreshing(false);
  }, [refreshOutlets]);

  useFocusEffect(
    useCallback(() => {
      refreshOutlets();
    }, [refreshOutlets])
  );

  const handleSave = async () => {
    if (!form.name.trim() || (!form.id && !form.code.trim())) {
      Alert.alert('Required Fields', 'Outlet name and code are required.');
      return;
    }
    try {
      setSaving(true);
      if (form.id) await canteenManagerApi.updateOutlet(form.id, form);
      else await canteenManagerApi.createOutlet(form);
      setFormOpen(false);
      await refreshOutlets();
      Alert.alert('Saved', form.id ? 'Outlet updated.' : 'Outlet created.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save outlet.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (outlet) => {
    try {
      await canteenManagerApi.toggleOutletStatus(outlet.id);
      await refreshOutlets();
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to toggle outlet status.');
    }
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
          title="+ Add Outlet"
          size="sm"
          onPress={() => {
            setForm(EMPTY_OUTLET);
            setFormOpen(true);
          }}
        />
      </View>

      {outlets.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No campus canteen outlets configured.</Text>
        </Card>
      ) : (
        outlets.map((o, idx) => (
          <Card key={o.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{o.name}</Text>
                <Text style={styles.subText}>
                  Code: {o.code} • {o.location}
                </Text>
                <Text style={styles.subText}>
                  Hours: {o.openingTime} – {o.closingTime} • Phone: {readVal(o, 'contactPhone')}
                </Text>
                {o.assignedChef || o.assignedCashier ? (
                  <Text style={styles.subText}>
                    Chef: {readVal(o, 'assignedChef')} • Cashier: {readVal(o, 'assignedCashier')}
                  </Text>
                ) : null}
              </View>
              <Badge text={o.status} variant={badgeVariantForStatus(o.status)} />
            </View>
            <View style={styles.actionRow}>
              <Button
                title="Edit"
                size="sm"
                variant="outline"
                onPress={() => {
                  setForm({
                    id: o.id,
                    code: o.code || '',
                    name: o.name || '',
                    location: o.location || 'Main Campus',
                    openingTime: o.openingTime || '08:00',
                    closingTime: o.closingTime || '16:30',
                    contactPhone: o.contactPhone || '',
                    contactEmail: o.contactEmail || '',
                    fssaiLicenseNumber: o.fssaiLicenseNumber || '',
                    assignedChef: o.assignedChef || '',
                    assignedCashier: o.assignedCashier || '',
                    isOrderAcceptanceEnabled: o.isOrderAcceptanceEnabled !== false,
                  });
                  setFormOpen(true);
                }}
                style={styles.flexOne}
              />
              <Button
                title={o.status === 'Active' ? 'Close' : 'Activate'}
                size="sm"
                variant={o.status === 'Active' ? 'danger' : 'primary'}
                onPress={() => handleToggleStatus(o)}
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
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScroll}
            >
              <Text style={styles.modalTitle}>{form.id ? 'Edit Outlet' : 'Add Canteen Outlet'}</Text>
              <Input
                label="Outlet Code *"
                editable={!form.id}
                value={form.code}
                onChangeText={(v) => setForm({ ...form, code: v })}
              />
              <Input label="Outlet Name *" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
              <Input label="Location" value={form.location} onChangeText={(v) => setForm({ ...form, location: v })} />
              <Input label="Opening Time" value={form.openingTime} onChangeText={(v) => setForm({ ...form, openingTime: v })} />
              <Input label="Closing Time" value={form.closingTime} onChangeText={(v) => setForm({ ...form, closingTime: v })} />
              <Input label="Contact Phone" keyboardType="phone-pad" value={form.contactPhone} onChangeText={(v) => setForm({ ...form, contactPhone: v })} />
              <Input label="FSSAI License No" value={form.fssaiLicenseNumber} onChangeText={(v) => setForm({ ...form, fssaiLicenseNumber: v })} />
              <Input label="Assigned Chef" value={form.assignedChef} onChangeText={(v) => setForm({ ...form, assignedChef: v })} />
              <Input label="Assigned Cashier" value={form.assignedCashier} onChangeText={(v) => setForm({ ...form, assignedCashier: v })} />

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Accepting Live Orders</Text>
                <Switch
                  value={form.isOrderAcceptanceEnabled}
                  onValueChange={(v) => setForm({ ...form, isOrderAcceptanceEnabled: v })}
                />
              </View>

              <View style={styles.actionRow}>
                <Button title="Cancel" variant="outline" onPress={() => setFormOpen(false)} style={styles.flexOne} />
                <Button title={saving ? 'Saving...' : 'Save Outlet'} onPress={handleSave} disabled={saving} style={styles.flexOne} />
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
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textMuted },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  switchLabel: { ...typography.body, fontWeight: '600', color: colors.text },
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
});
