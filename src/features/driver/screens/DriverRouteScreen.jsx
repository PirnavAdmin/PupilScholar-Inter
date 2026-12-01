import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { driverApi } from '../services/driverApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function DriverRouteScreen() {
  const [routeData, setRouteData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadRoute = useCallback(async () => {
    try {
      const res = await driverApi.getRoute();
      setRouteData(res.data);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load assigned route.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRoute();
    }, [loadRoute])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRoute();
    setRefreshing(false);
  };

  const stops = routeData?.stops || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Card style={styles.heroCard} padding={spacing.lg}>
        <View style={styles.heroHeader}>
          <Badge text={routeData?.routeCode || 'R-04'} variant="info" />
          <Text style={styles.distanceText}>
            {routeData?.totalDistanceKm || 24.5} km
          </Text>
        </View>
        <Text style={styles.routeName}>{routeData?.routeName || 'Assigned Route'}</Text>
        <Text style={styles.metaText}>
          Vehicle: {routeData?.vehicleNumber || 'AP-29-TB-4412'} • {routeData?.vehicleModel || 'Bus'}
        </Text>
        <Text style={styles.metaText}>
          Attendant: {routeData?.attendantName || 'N/A'} ({routeData?.attendantPhone || '--'})
        </Text>
      </Card>

      <Text style={styles.sectionTitle}>Pickup & Drop Stops ({stops.length})</Text>

      {stops.map((stop, idx) => (
        <Card key={stop.id || idx} style={styles.stopCard} padding={spacing.md}>
          <View style={styles.stopRow}>
            <View style={styles.orderCircle}>
              <Text style={styles.orderText}>{stop.order || idx + 1}</Text>
            </View>
            <View style={styles.stopInfo}>
              <Text style={styles.stopName}>{stop.name}</Text>
              <View style={styles.stopMetaRow}>
                <Ionicons name="time-outline" size={14} color={colors.secondary} />
                <Text style={styles.stopTime}>{stop.time}</Text>
              </View>
            </View>
            <Badge
              text={`${stop.studentsCount || 0} Students`}
              variant={stop.studentsCount > 0 ? 'success' : 'neutral'}
            />
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  heroCard: {
    marginBottom: spacing.md,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  distanceText: {
    ...typography.subtitle,
    color: colors.primary,
    fontWeight: '700',
  },
  routeName: {
    ...typography.title,
    fontSize: 18,
    marginBottom: 4,
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  stopCard: {
    marginBottom: spacing.xs + 2,
  },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderCircle: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  orderText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  stopInfo: {
    flex: 1,
  },
  stopName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  stopMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  stopTime: {
    ...typography.caption,
    color: colors.secondary,
  },
});
