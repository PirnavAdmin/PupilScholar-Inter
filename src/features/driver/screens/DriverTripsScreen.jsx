import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import ActiveTripBanner from '../components/ActiveTripBanner';
import { driverApi } from '../services/driverApi';
import { colors, spacing, typography } from '../../../utils/theme';

export default function DriverTripsScreen() {
  const [trips, setTrips] = useState([]);
  const [odometerInput, setOdometerInput] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadTrips = useCallback(async () => {
    try {
      const res = await driverApi.getTrips();
      setTrips(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Unable to load trips.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTrips();
    }, [loadTrips])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTrips();
    setRefreshing(false);
  };

  const handleStart = async (trip) => {
    setLoading(true);
    try {
      const odo = odometerInput ? Number(odometerInput) : undefined;
      await driverApi.startTrip(trip.id, { odometer: odo });
      setOdometerInput('');
      await loadTrips();
      Alert.alert('Trip Started', `${trip.tripName} is now live.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEnd = async (trip) => {
    setLoading(true);
    try {
      const odo = odometerInput ? Number(odometerInput) : undefined;
      await driverApi.endTrip(trip.id, { odometer: odo });
      setOdometerInput('');
      await loadTrips();
      Alert.alert('Trip Completed', `${trip.tripName} has been closed.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={trips}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={
          <Card style={styles.odoCard} padding={spacing.md}>
            <Text style={styles.headerTitle}>Trip Odometer Reading (Optional)</Text>
            <Input
              placeholder="Enter current odometer km (e.g. 48235)"
              value={odometerInput}
              onChangeText={setOdometerInput}
              keyboardType="numeric"
              icon="speedometer-outline"
            />
          </Card>
        }
        renderItem={({ item }) => (
          <ActiveTripBanner
            trip={item}
            onStart={handleStart}
            onEnd={handleEnd}
            loading={loading}
          />
        )}
        ListEmptyComponent={
          <Card padding={spacing.lg}>
            <Text style={styles.emptyText}>No trips scheduled for today.</Text>
          </Card>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  odoCard: {
    marginBottom: spacing.md,
  },
  headerTitle: {
    ...typography.title,
    fontSize: 15,
    marginBottom: spacing.xs,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
