import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import KpiStatCard from '../components/KpiStatCard';
import TripStatusCard from '../components/TripStatusCard';
import { transportManagerApi } from '../services/transportManagerApi';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function TransportDashboardScreen({ navigation }) {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await transportManagerApi.getDashboard();
      setDashboard(res.data);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load transport dashboard.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  };

  const recentTrips = dashboard?.recentTrips || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Manager Header Banner */}
      <Card style={styles.bannerCard} padding={spacing.lg}>
        <View style={styles.bannerRow}>
          <View style={styles.avatarCircle}>
            <Ionicons name="git-network" size={26} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerLabel}>Transport Manager Console</Text>
            <Text style={styles.managerName}>{user?.name || 'K. Venkatesh'}</Text>
            <Text style={styles.bannerSub}>
              {dashboard?.activeTrips || 0} Active Trips • {dashboard?.maintenanceVehicles || 0} In Maintenance
            </Text>
          </View>
        </View>
      </Card>

      {/* KPI Grid */}
      <Text style={styles.sectionTitle}>Fleet Overview</Text>
      <View style={styles.kpiGrid}>
        <KpiStatCard
          title="Total Vehicles"
          value={dashboard?.totalVehicles ?? 0}
          subtitle={`${dashboard?.activeVehicles ?? 0} Active`}
          icon="bus-outline"
          color={colors.primary}
          onPress={() => navigation.navigate('TMFleetTab')}
        />
        <KpiStatCard
          title="Drivers"
          value={dashboard?.totalDrivers ?? 0}
          subtitle="Roster & Docs"
          icon="id-card-outline"
          color={colors.success}
          onPress={() => navigation.navigate('TMDrivers')}
        />
        <KpiStatCard
          title="Routes"
          value={dashboard?.totalRoutes ?? 0}
          subtitle="Active Corridors"
          icon="map-outline"
          color={colors.secondary}
          onPress={() => navigation.navigate('TMRoutes')}
        />
        <KpiStatCard
          title="Students"
          value={dashboard?.assignedStudents ?? 0}
          subtitle="Transport Enrolled"
          icon="people-outline"
          color={colors.warning}
          onPress={() => navigation.navigate('TMAssignments')}
        />
      </View>

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Management Shortcuts</Text>
      <View style={styles.shortcutRow}>
        <Card
          style={styles.shortcutCard}
          padding={spacing.md}
          onPress={() => navigation.navigate('TMOperationsTab')}
        >
          <Ionicons name="navigate-outline" size={22} color={colors.success} />
          <Text style={styles.shortcutTitle}>Trips & GPS</Text>
        </Card>
        <Card
          style={styles.shortcutCard}
          padding={spacing.md}
          onPress={() => navigation.navigate('TMReports')}
        >
          <Ionicons name="bar-chart-outline" size={22} color={colors.primary} />
          <Text style={styles.shortcutTitle}>Reports</Text>
        </Card>
      </View>

      {/* Live / Recent Trips */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today's Operations</Text>
        <TouchableOpacity onPress={() => navigation.navigate('TMOperationsTab')}>
          <Text style={styles.linkText}>View All</Text>
        </TouchableOpacity>
      </View>

      {recentTrips.map((trip) => (
        <TripStatusCard key={trip.id} trip={trip} />
      ))}

      {recentTrips.length === 0 && (
        <Card padding={spacing.md}>
          <View style={styles.emptyRow}>
            <Text style={styles.emptyText}>No active trips reported yet.</Text>
            <Badge text="Standby" variant="neutral" />
          </View>
        </Card>
      )}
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
  bannerCard: {
    backgroundColor: colors.primary,
    marginBottom: spacing.md,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  bannerLabel: {
    fontSize: 12,
    color: colors.primaryLight,
  },
  managerName: {
    ...typography.title,
    color: colors.white,
    fontWeight: '700',
  },
  bannerSub: {
    fontSize: 12,
    color: colors.primaryLight,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginVertical: spacing.sm,
  },
  linkText: {
    ...typography.caption,
    color: colors.secondary,
    fontWeight: '600',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  shortcutRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  shortcutCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  shortcutTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  emptyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
  },
});
