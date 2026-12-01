import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import VehicleFormModal from '../components/VehicleFormModal';
import { transportManagerApi } from '../services/transportManagerApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function FleetVehiclesScreen() {
  const [activeTab, setActiveTab] = useState('VEHICLES'); // 'VEHICLES' | 'MAINTENANCE'
  const [vehicles, setVehicles] = useState([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Vehicle Modal
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [saving, setSaving] = useState(false);

  // Maintenance Modal
  const [mntModalOpen, setMntModalOpen] = useState(false);
  const [mntVehicle, setMntVehicle] = useState('');
  const [mntService, setMntService] = useState('');
  const [mntCost, setMntCost] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [vehRes, mntRes] = await Promise.all([
        transportManagerApi.getVehicles(),
        transportManagerApi.getMaintenance(),
      ]);
      setVehicles(Array.isArray(vehRes.data) ? vehRes.data : []);
      setMaintenanceLogs(Array.isArray(mntRes.data) ? mntRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load fleet data.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleSaveVehicle = async (payload) => {
    setSaving(true);
    try {
      if (editingVehicle) {
        await transportManagerApi.updateVehicle(editingVehicle.id, payload);
      } else {
        await transportManagerApi.createVehicle(payload);
      }
      setVehicleModalOpen(false);
      setEditingVehicle(null);
      await loadData();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddMaintenance = async () => {
    if (!mntVehicle.trim() || !mntService.trim()) {
      Alert.alert('Validation', 'Please enter vehicle number and service description.');
      return;
    }
    setSaving(true);
    try {
      await transportManagerApi.createMaintenance({
        vehicleNumber: mntVehicle.trim().toUpperCase(),
        serviceType: mntService.trim(),
        cost: Number(mntCost) || 0,
      });
      setMntModalOpen(false);
      setMntVehicle('');
      setMntService('');
      setMntCost('');
      await loadData();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter(
      (v) =>
        v.registrationNumber.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        (v.driverName || '').toLowerCase().includes(q)
    );
  }, [vehicles, search]);

  return (
    <View style={styles.container}>
      <View style={styles.topControls}>
        <View style={styles.segmentRow}>
          {['VEHICLES', 'MAINTENANCE'].map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.segmentBtn, activeTab === tab && styles.segmentActive]}
            >
              <Text
                style={[
                  styles.segmentText,
                  activeTab === tab && styles.segmentTextActive,
                ]}
              >
                {tab === 'VEHICLES'
                  ? `Vehicles (${vehicles.length})`
                  : `Maintenance (${maintenanceLogs.length})`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.actionBar}>
          {activeTab === 'VEHICLES' ? (
            <>
              <View style={{ flex: 1 }}>
                <Input
                  placeholder="Search registration or model..."
                  value={search}
                  onChangeText={setSearch}
                  icon="search-outline"
                />
              </View>
              <Button
                title="+ Add"
                variant="success"
                size="sm"
                onPress={() => {
                  setEditingVehicle(null);
                  setVehicleModalOpen(true);
                }}
              />
            </>
          ) : (
            <Button
              title="+ Log Maintenance Service"
              variant="primary"
              size="sm"
              style={{ flex: 1 }}
              onPress={() => setMntModalOpen(true)}
            />
          )}
        </View>
      </View>

      {activeTab === 'VEHICLES' ? (
        <FlatList
          data={filteredVehicles}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <Card
              style={styles.itemCard}
              padding={spacing.md}
              onPress={() => {
                setEditingVehicle(item);
                setVehicleModalOpen(true);
              }}
            >
              <View style={styles.itemHeader}>
                <View style={styles.titleRow}>
                  <Ionicons name="bus" size={20} color={colors.primary} />
                  <Text style={styles.regNo}>{item.registrationNumber}</Text>
                </View>
                <Badge
                  text={item.status}
                  variant={item.status === 'ACTIVE' ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.modelText}>
                {item.model} • {item.capacity} Seats ({item.fuelType})
              </Text>
              <Text style={styles.metaText}>
                Route: {item.routeCode || 'Unassigned'} • Driver: {item.driverName || 'Unassigned'}
              </Text>
            </Card>
          )}
        />
      ) : (
        <FlatList
          data={maintenanceLogs}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <Card style={styles.itemCard} padding={spacing.md}>
              <View style={styles.itemHeader}>
                <Text style={styles.regNo}>{item.vehicleNumber}</Text>
                <Badge
                  text={item.status}
                  variant={item.status === 'COMPLETED' ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.modelText}>{item.serviceType}</Text>
              <Text style={styles.metaText}>
                Cost: ₹ {item.cost} • Date: {item.date}
              </Text>
            </Card>
          )}
        />
      )}

      <VehicleFormModal
        visible={vehicleModalOpen}
        onClose={() => {
          setVehicleModalOpen(false);
          setEditingVehicle(null);
        }}
        onSubmit={handleSaveVehicle}
        initialVehicle={editingVehicle}
        loading={saving}
      />

      <Modal visible={mntModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Log Vehicle Maintenance</Text>
            <Input
              label="Vehicle Number"
              placeholder="e.g. TS-07-UB-1920"
              value={mntVehicle}
              onChangeText={setMntVehicle}
              autoCapitalize="characters"
              icon="bus-outline"
            />
            <Input
              label="Service / Repair Description"
              placeholder="e.g. Brake Overhaul"
              value={mntService}
              onChangeText={setMntService}
              icon="construct-outline"
            />
            <Input
              label="Estimated Cost (₹)"
              placeholder="e.g. 5000"
              value={mntCost}
              onChangeText={setMntCost}
              keyboardType="numeric"
              icon="cash-outline"
            />
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
                size="sm"
                onPress={() => setMntModalOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Log"
                variant="success"
                size="sm"
                loading={saving}
                onPress={handleAddMaintenance}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topControls: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: 4,
    marginBottom: spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  segmentActive: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.white,
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  itemCard: {
    marginBottom: spacing.xs + 2,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  regNo: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  modelText: {
    ...typography.body,
    fontWeight: '500',
  },
  metaText: {
    ...typography.caption,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    borderRadius: borderRadius.lg,
  },
  modalTitle: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
