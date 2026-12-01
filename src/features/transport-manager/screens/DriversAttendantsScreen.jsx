import React, { useState, useCallback } from 'react';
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
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import { transportManagerApi } from '../services/transportManagerApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function DriversAttendantsScreen() {
  const [segment, setSegment] = useState('DRIVERS'); // 'DRIVERS' | 'ATTENDANTS'
  const [drivers, setDrivers] = useState([]);
  const [attendants, setAttendants] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [license, setLicense] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [drvRes, attRes] = await Promise.all([
        transportManagerApi.getDrivers(),
        transportManagerApi.getAttendants(),
      ]);
      setDrivers(Array.isArray(drvRes.data) ? drvRes.data : []);
      setAttendants(Array.isArray(attRes.data) ? attRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load drivers and attendants.');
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

  const handleAddDriver = async () => {
    if (!name.trim() || !phone.trim() || !license.trim()) {
      Alert.alert('Validation', 'Please enter name, phone, and license number.');
      return;
    }
    setSaving(true);
    try {
      await transportManagerApi.createDriver({
        name: name.trim(),
        phone: phone.trim(),
        licenseNumber: license.trim().toUpperCase(),
      });
      setModalVisible(false);
      setName('');
      setPhone('');
      setLicense('');
      await loadData();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const listData = segment === 'DRIVERS' ? drivers : attendants;

  return (
    <View style={styles.container}>
      <View style={styles.headerPanel}>
        <View style={styles.segmentRow}>
          {['DRIVERS', 'ATTENDANTS'].map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setSegment(tab)}
              style={[styles.segmentBtn, segment === tab && styles.segmentActive]}
            >
              <Text
                style={[
                  styles.segmentText,
                  segment === tab && styles.segmentTextActive,
                ]}
              >
                {tab === 'DRIVERS'
                  ? `Drivers (${drivers.length})`
                  : `Bus Attendants (${attendants.length})`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {segment === 'DRIVERS' && (
          <Button
            title="+ Register Driver"
            variant="success"
            size="sm"
            onPress={() => setModalVisible(true)}
          />
        )}
      </View>

      <FlatList
        data={listData}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <Card style={styles.card} padding={spacing.md}>
            <View style={styles.topRow}>
              <Text style={styles.name}>{item.name}</Text>
              <Badge
                text={item.status}
                variant={
                  item.status === 'ON_DUTY' || item.status === 'ACTIVE'
                    ? 'success'
                    : 'info'
                }
              />
            </View>
            <Text style={styles.meta}>Phone: {item.phone}</Text>
            {segment === 'DRIVERS' ? (
              <Text style={styles.meta}>
                License: {item.licenseNumber} • Vehicle: {item.assignedVehicle || 'Unassigned'}
              </Text>
            ) : (
              <Text style={styles.meta}>Assigned Route: {item.routeCode || 'Unassigned'}</Text>
            )}
          </Card>
        )}
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Register New Driver</Text>
            <Input
              label="Full Name"
              placeholder="e.g. V. Srinivas Rao"
              value={name}
              onChangeText={setName}
              icon="person-outline"
            />
            <Input
              label="Mobile Phone"
              placeholder="e.g. +91 98480 99887"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              icon="call-outline"
            />
            <Input
              label="Driving License Number"
              placeholder="e.g. TS09-2021-0098123"
              value={license}
              onChangeText={setLicense}
              autoCapitalize="characters"
              icon="card-outline"
            />
            <View style={styles.modalBtns}>
              <Button
                title="Cancel"
                variant="outline"
                size="sm"
                onPress={() => setModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save"
                variant="success"
                size="sm"
                loading={saving}
                onPress={handleAddDriver}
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
  headerPanel: {
    padding: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: 4,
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
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  card: {
    marginBottom: spacing.xs + 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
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
  modalBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
