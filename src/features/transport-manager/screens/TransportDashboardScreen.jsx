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
import Button from '../../../components/Button';
import KpiStatCard from '../components/KpiStatCard';
import TripStatusCard from '../components/TripStatusCard';
import { transportManagerApi } from '../services/transportManagerApi';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function TransportDashboardScreen({ navigation }) {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [lastSynced, setLastSynced] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await transportManagerApi.getDashboard();
      setDashboard(res.data);
      setLastSynced(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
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
  const occupancyList = dashboard?.seatOccupancyMatrix || [];
  const routeDist = dashboard?.routeDistribution || [];
  const maintenanceList = dashboard?.maintenanceSchedule || [];
  const compliance = dashboard?.complianceWarnings;
  const attSummary = dashboard?.attendanceSummary;
  const holidays = dashboard?.upcomingHolidays || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Greeting & Refresh Banner */}
      <Card style={styles.bannerCard} padding={spacing.lg}>
        <View style={styles.bannerRow}>
          <View style={styles.avatarCircle}>
            <Ionicons name="git-network" size={24} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.greetingText}>
              {getTimeGreeting()}, {user?.name || 'Transport Manager'}!
            </Text>
            <Text style={styles.bannerSub}>
              Transport Manager • Synced {lastSynced || 'Just now'}
            </Text>
          </View>
          <TouchableOpacity onPress={onRefresh} style={styles.refreshIconBtn}>
            <Ionicons name="refresh" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>
      </Card>

      {/* 4 Balanced KPI Cards (2x2 Grid: Vehicles, Routes, Transport Crew, Students) */}
      <View style={styles.kpiGrid}>
        <KpiStatCard
          title="Total Vehicles"
          value={dashboard?.totalVehicles ?? 0}
          subtitle={`${dashboard?.activeVehicles ?? 0} Active • Fleet`}
          icon="bus-outline"
          color={colors.primary}
          onPress={() => navigation.navigate('TMFleetTab')}
        />
        <KpiStatCard
          title="Active Routes"
          value={dashboard?.totalRoutes ?? 0}
          subtitle={`${dashboard?.totalStops ?? 0} Stops • Covered`}
          icon="map-outline"
          color={colors.success}
          onPress={() => navigation.navigate('TMRoutes')}
        />
        <KpiStatCard
          title="Transport Crew"
          value={dashboard?.totalDrivers ?? 0}
          subtitle={`${dashboard?.activeDrivers ?? 0} Drivers • ${dashboard?.totalAttendants ?? 0} Attendants`}
          icon="people-outline"
          color={colors.secondary}
          onPress={() => navigation.navigate('TMDrivers')}
        />
        <KpiStatCard
          title="Transport Students"
          value={dashboard?.assignedStudents ?? 0}
          subtitle={`${dashboard?.capacityUtilizedPct ?? 0}% Capacity Utilized`}
          icon="school-outline"
          color={colors.warning}
          onPress={() => navigation.navigate('TMAssignments')}
        />
      </View>

      {/* Quick Actions Strip (Setup | Operations | Reports) */}
      <View style={styles.quickStrip}>
        <TouchableOpacity
          style={[styles.quickPill, { borderColor: colors.primary + '40' }]}
          onPress={() => navigation.navigate('TMFleetTab')}
        >
          <Ionicons name="construct-outline" size={16} color={colors.primary} />
          <Text style={[styles.quickText, { color: colors.primary }]}>Setup</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickPill, { borderColor: colors.success + '50' }]}
          onPress={() => navigation.navigate('TMOperationsTab')}
        >
          <Ionicons name="bus-outline" size={16} color={colors.success} />
          <Text style={[styles.quickText, { color: colors.success }]}>Operations</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickPill, { borderColor: colors.warning + '50' }]}
          onPress={() => navigation.navigate('TMReports')}
        >
          <Ionicons name="bar-chart-outline" size={16} color={colors.warning} />
          <Text style={[styles.quickText, { color: colors.warning }]}>Reports</Text>
        </TouchableOpacity>
      </View>

      {/* Regulatory Compliance Warning Banner */}
      {compliance && (
        <Card
          style={styles.warningCard}
          padding={spacing.md}
          onPress={() => navigation.navigate('TMDrivers')}
        >
          <View style={styles.warningHeader}>
            <View style={styles.warningTitleRow}>
              <Ionicons name="warning-outline" size={18} color={colors.warning} />
              <Text style={styles.warningTitle}>Regulatory Compliance Warning</Text>
            </View>
            <Badge text="Action Required" variant="warning" />
          </View>
          <Text style={styles.warningText}>{compliance.summaryText}</Text>
        </Card>
      )}

      {/* Today's Transport Status */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today's Transport Status</Text>
        <TouchableOpacity onPress={() => navigation.navigate('TMOperationsTab')}>
          <Text style={styles.linkText}>Open Operations ›</Text>
        </TouchableOpacity>
      </View>

      {recentTrips.slice(0, 3).map((trip) => (
        <TripStatusCard key={trip.id} trip={trip} />
      ))}

      {/* Vehicle Seat Occupancy Matrix */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Vehicle Seat Occupancy Matrix</Text>
        <TouchableOpacity onPress={() => navigation.navigate('TMFleetTab')}>
          <Text style={styles.linkText}>View Fleet ›</Text>
        </TouchableOpacity>
      </View>

      <Card style={styles.matrixCard} padding={spacing.md}>
        {occupancyList.slice(0, 4).map((veh, idx) => (
          <View
            key={veh.id || idx}
            style={[
              styles.matrixRow,
              idx === Math.min(occupancyList.length, 4) - 1 && { borderBottomWidth: 0 },
            ]}
          >
            <Text style={styles.matrixLabel}>
              {veh.registrationNumber} ({veh.vehicleType})
            </Text>
            <Text style={styles.matrixVal}>
              {veh.occupied} / {veh.capacity}
            </Text>
          </View>
        ))}
      </Card>

      {/* Route-wise Student Distribution */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Route-wise Student Distribution</Text>
        <TouchableOpacity onPress={() => navigation.navigate('TMRoutes')}>
          <Text style={styles.linkText}>Route Network ›</Text>
        </TouchableOpacity>
      </View>

      {routeDist.slice(0, 3).map((r) => (
        <Card key={r.id || r.code} style={styles.routeDistCard} padding={spacing.md}>
          <View style={styles.routeDistRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.routeName}>{r.name}</Text>
              <Text style={styles.routeMeta}>
                {r.code} • {r.distanceKm} KM
              </Text>
            </View>
            <Badge
              text={`${r.assignedStudents} Student${r.assignedStudents === 1 ? '' : 's'}`}
              variant="info"
            />
          </View>
        </Card>
      ))}

      {/* Fleet Maintenance & Readiness */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Fleet Maintenance & Readiness</Text>
        <TouchableOpacity onPress={() => navigation.navigate('TMFleetTab')}>
          <Text style={styles.linkText}>Logs ›</Text>
        </TouchableOpacity>
      </View>

      {maintenanceList.slice(0, 2).map((m) => (
        <Card key={m.id} style={styles.maintCard} padding={spacing.md}>
          <View style={styles.routeDistRow}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text style={styles.routeName}>{m.vehicleNumber}</Text>
              <Text style={styles.routeMeta}>
                {m.serviceType} • Due: {m.nextDueDate || m.date}
              </Text>
            </View>
            <Badge text={m.status} variant="warning" />
          </View>
        </Card>
      ))}

      {/* Compact My Attendance & Upcoming Holidays Shortcuts */}
      <View style={styles.hrPreviewRow}>
        <Card
          style={styles.hrPreviewCard}
          padding={spacing.md}
          onPress={() => navigation.navigate('TMAttendance')}
        >
          <Text style={styles.hrPreviewTitle}>My Attendance</Text>
          <Text style={styles.hrPreviewVal}>{attSummary?.presentPercent ?? 0}% Present</Text>
          <Text style={styles.hrPreviewSub}>
            {attSummary?.status || 'Not Checked In'}
          </Text>
        </Card>

        <Card
          style={styles.hrPreviewCard}
          padding={spacing.md}
          onPress={() => navigation.navigate('TMHolidays')}
        >
          <Text style={styles.hrPreviewTitle}>Holidays ({holidays.length})</Text>
          <Text style={styles.hrPreviewVal} numberOfLines={1}>
            {holidays[0]?.title || 'Upcoming'}
          </Text>
          <Text style={styles.hrPreviewSub}>
            {holidays[0]?.daysLeft ? `In ${holidays[0].daysLeft} Days` : 'Calendar'}
          </Text>
        </Card>
      </View>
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
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  greetingText: {
    ...typography.title,
    color: colors.white,
    fontWeight: '700',
    fontSize: 16,
  },
  bannerSub: {
    fontSize: 12,
    color: colors.primaryLight,
    marginTop: 2,
  },
  refreshIconBtn: {
    padding: spacing.xs,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickStrip: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  quickPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm + 2,
  },
  quickText: {
    fontSize: 13,
    fontWeight: '700',
  },
  warningCard: {
    backgroundColor: colors.warningLight,
    borderWidth: 1,
    borderColor: colors.warning + '60',
    marginBottom: spacing.md,
  },
  warningHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  warningTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: spacing.xs,
  },
  warningTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  warningText: {
    fontSize: 12,
    color: colors.text,
    lineHeight: 17,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginVertical: spacing.sm,
  },
  linkText: {
    ...typography.caption,
    color: colors.secondary,
    fontWeight: '700',
  },
  matrixCard: {
    marginBottom: spacing.sm,
  },
  matrixRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  matrixLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  matrixVal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  routeDistCard: {
    marginBottom: spacing.xs + 2,
  },
  routeDistRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routeName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  routeMeta: {
    ...typography.caption,
    marginTop: 2,
  },
  maintCard: {
    marginBottom: spacing.xs + 2,
  },
  hrPreviewRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  hrPreviewCard: {
    flex: 1,
  },
  hrPreviewTitle: {
    ...typography.caption,
    fontWeight: '700',
  },
  hrPreviewVal: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
    marginTop: 4,
  },
  hrPreviewSub: {
    ...typography.caption,
    marginTop: 2,
  },
});
