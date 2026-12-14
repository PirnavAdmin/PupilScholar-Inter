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

export default function CanteenMgrStaffScreen() {
  const { outlets, refreshOutlets } = useCanteenManager();
  const [staffList, setStaffList] = useState([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [assignOutletTarget, setAssignOutletTarget] = useState(null);
  const [selectedStaffName, setSelectedStaffName] = useState('');
  const [roleSlot, setRoleSlot] = useState('chef'); // 'chef' | 'cashier'
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      refreshOutlets();
      const list = await canteenManagerApi.getOutletStaffOptions();
      setStaffList(list);
    } finally {
      setRefreshing(false);
    }
  }, [refreshOutlets]);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staffList.filter((s) => {
      if (!q) return true;
      return `${s.fullName || s.name || ''} ${s.role || s.designation || ''} ${s.email || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [staffList, search]);

  const handleAssignSave = async () => {
    if (!assignOutletTarget || !selectedStaffName.trim()) {
      Alert.alert('Select Staff', 'Choose a staff member to assign.');
      return;
    }
    try {
      setSaving(true);
      await canteenManagerApi.updateOutlet(assignOutletTarget.id, {
        ...assignOutletTarget,
        assignedChef:
          roleSlot === 'chef' ? selectedStaffName.trim() : assignOutletTarget.assignedChef,
        assignedCashier:
          roleSlot === 'cashier' ? selectedStaffName.trim() : assignOutletTarget.assignedCashier,
      });
      setAssignOutletTarget(null);
      await refreshOutlets();
      Alert.alert('Assigned', 'Outlet staff assignment updated.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to assign staff.');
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
      <Text style={styles.sectionTitle}>Outlet Assignments</Text>
      {outlets.map((o, idx) => (
        <Card key={o.id ?? idx} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.flexOne}>
              <Text style={styles.title}>{o.name}</Text>
              <Text style={styles.subText}>Chef: {readVal(o, 'assignedChef')}</Text>
              <Text style={styles.subText}>Cashier: {readVal(o, 'assignedCashier')}</Text>
            </View>
            <Button
              title="Assign"
              size="sm"
              variant="outline"
              onPress={() => {
                setAssignOutletTarget(o);
                setSelectedStaffName('');
              }}
            />
          </View>
        </Card>
      ))}

      <Text style={styles.sectionTitle}>Available Canteen Staff ({filteredStaff.length})</Text>
      <Input
        placeholder="Search staff name, role, email..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      {filteredStaff.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No staff records returned from backend.</Text>
        </Card>
      ) : (
        filteredStaff.map((s, idx) => (
          <Card key={s.id ?? s.staffId ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(s, 'fullName', 'name')}</Text>
                <Text style={styles.subText}>
                  {readVal(s, 'role', 'designation', 'staffType')} •{' '}
                  {readVal(s, 'email', 'phoneNumber')}
                </Text>
              </View>
              <Badge
                text={readVal(s, 'status') === '--' ? 'Active' : s.status}
                variant={badgeVariantForStatus(s.status || 'Active')}
              />
            </View>
          </Card>
        ))
      )}

      <Modal
        visible={Boolean(assignOutletTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setAssignOutletTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalScroll}>
              <Text style={styles.modalTitle}>Assign to {assignOutletTarget?.name}</Text>

              <View style={styles.chipWrap}>
                {[
                  { key: 'chef', label: 'Kitchen Chef' },
                  { key: 'cashier', label: 'Cashier' },
                ].map((r) => (
                  <TouchableOpacity
                    key={r.key}
                    style={[styles.chip, roleSlot === r.key && styles.chipActive]}
                    onPress={() => setRoleSlot(r.key)}
                  >
                    <Text style={[styles.chipText, roleSlot === r.key && styles.chipTextActive]}>
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.chipWrap}>
                {staffList.slice(0, 15).map((s, i) => {
                  const name = s.fullName || s.name || `Staff ${i + 1}`;
                  const act = selectedStaffName === name;
                  return (
                    <TouchableOpacity
                      key={s.id ?? i}
                      style={[styles.chip, act && styles.chipActive]}
                      onPress={() => setSelectedStaffName(name)}
                    >
                      <Text style={[styles.chipText, act && styles.chipTextActive]}>{name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="Or Enter Name Directly"
                value={selectedStaffName}
                onChangeText={setSelectedStaffName}
              />

              <View style={styles.btnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setAssignOutletTarget(null)}
                  style={styles.flexOne}
                />
                <Button
                  title={saving ? 'Saving...' : 'Save Assignment'}
                  onPress={handleAssignSave}
                  disabled={saving}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  sectionTitle: { ...typography.title, fontSize: 15, color: colors.text, marginTop: 4 },
  card: { padding: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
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
  btnRow: { flexDirection: 'row', gap: 8 },
});
