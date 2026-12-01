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
import TripStatusCard from '../components/TripStatusCard';
import { transportManagerApi } from '../services/transportManagerApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function OperationsTripsGpsScreen() {
  const [tab, setTab] = useState('TRIPS'); // 'TRIPS' | 'GPS'
  const [trips, setTrips] = useState([]);
  const [gpsList, setGpsList] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // New Trip Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [tripName, setTripName] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [driverName, setDriverName] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [saving, setSaving] = useState(false);

  const loadOperations = useCallback(async () => {
    try {
      const [tripsRes, gpsRes] = await Promise.all([
        transportManagerApi.getTrips(),
        transportManagerApi.getGpsFeed(),
      ]);
      setTrips(Array.isArray(tripsRes.data) ? tripsRes.data : []);
      setGpsList(Array.isArray(gpsRes.data) ? gpsRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load operations data.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadOperations();
    }, [loadOperations])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOperations();
    setRefreshing(false);
  };

  const handleScheduleTrip = async () => {
    if (!tripName.trim() || !vehicleNumber.trim() || !driverName.trim()) {
      Alert.alert('Validation', 'Please enter trip name, vehicle, and driver.');
      return;
    }
    setSaving(true);
    try {
      await transportManagerApi.createTrip({
        tripName: tripName.trim(),
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        driverName: driverName.trim(),
        scheduledTime: scheduledTime.trim() || '04:15 PM - 05:45 PM',
      });
      setModalVisible(false);
      setTripName('');
      setVehicleNumber('');
      setDriverName('');
      setScheduledTime('');
      await loadOperations();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerPanel}>
        <View style={styles.segmentRow}>
          {['TRIPS', 'GPS'].map((item) => (
            <TouchableOpacity
              key={item}
              onPress={() => setTab(item)}
              style={[styles.segmentBtn, tab === item && styles.segmentActive]}
            >
              <Text
                style={[
                  styles.segmentText,
                  tab === item && styles.segmentTextActive,
                ]}
              >
                {item === 'TRIPS'
                  ? `Scheduled Trips (${trips.length})`
                  : `Live GPS Feed (${gpsList.length})`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {tab === 'TRIPS' && (
          <Button
            title="+ Schedule Trip"
            variant="success"
            size="sm"
            onPress={() => setModalVisible(true)}
          />
        )}
      </View>

      {tab === 'TRIPS' ? (
        <FlatList
          data={trips}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => <TripStatusCard trip={item} />}
        />
      ) : (
        <FlatList
          data={gpsList}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <Card style={styles.gpsCard} padding={spacing.md}>
              <View style={styles.topRow}>
                <Text style={styles.gpsVeh}>
                  {item.vehicleNumber} ({item.routeCode})
                </Text>
                <Badge
                  text={item.status}
                  variant={item.status === 'MOVING' ? 'success' : 'info'}
                />
              </View>
              <Text style={styles.meta}>Driver: {item.driverName}</Text>
              <Text style={styles.coords}>
                Lat: {item.latitude} • Lng: {item.longitude} • {item.speedKmh} km/h
              </Text>
              <Text style={styles.updated}>Last Telemetry: {item.updatedAt}</Text>
            </Card>
          )}
        />
      )}

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Schedule New Trip</Text>
            <Input
              label="Trip Name"
              placeholder="e.g. Route R-04 Evening Drop"
              value={tripName}
              onChangeText={setTripName}
            />
            <Input
              label="Vehicle Registration"
              placeholder="e.g. AP-29-TB-4412"
              value={vehicleNumber}
              onChangeText={setVehicleNumber}
              autoCapitalize="characters"
            />
            <Input
              label="Driver Name"
              placeholder="e.g. S. Ramesh Kumar"
              value={driverName}
              onChangeText={setDriverName}
            />
            <Input
              label="Time Window"
              placeholder="e.g. 04:15 PM - 05:45 PM"
              value={scheduledTime}
              onChangeText={setScheduledTime}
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
                title="Create Trip"
                variant="success"
                size="sm"
                loading={saving}
                onPress={handleScheduleTrip}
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
  gpsCard: {
    marginBottom: spacing.xs + 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  gpsVeh: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
    ...typography.caption,
  },
  coords: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
    marginTop: 4,
  },
  updated: {
    ...typography.caption,
    color: colors.secondary,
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
