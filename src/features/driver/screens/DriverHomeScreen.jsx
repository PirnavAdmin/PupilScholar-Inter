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
import DutyCheckInCard from '../components/DutyCheckInCard';
import { driverApi } from '../services/driverApi';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function DriverHomeScreen({ navigation }) {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [trips, setTrips] = useState([]);
  const [stops, setStops] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [dashRes, attRes, tripsRes, routeRes] = await Promise.all([
        driverApi.getDashboard(),
        driverApi.getTodayAttendance(),
        driverApi.getTrips(),
        driverApi.getRoute(),
      ]);
      setDashboard(dashRes.data);
      setAttendance(attRes.data);
      const tList = Array.isArray(tripsRes.data) ? tripsRes.data : [];
      setTrips(tList);
      const stopList = routeRes.data?.stops || dashRes.data?.upcomingStops || [];
      setStops(Array.isArray(stopList) ? stopList : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load driver dashboard.');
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

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      const res = await driverApi.checkIn();
      setAttendance(res.data);
      Alert.alert('Checked In', 'Your daily shift attendance has been recorded.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      const res = await driverApi.checkOut();
      setAttendance(res.data);
      Alert.alert('Checked Out', 'Shift check-out recorded.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const morningTrip = trips.find((t) => t.type === 'MORNING') || trips[0];
  const eveningTrip = trips.find((t) => t.type === 'EVENING') || trips[1];
  const activeOrNextTrip =
    trips.find((t) => t.status === 'IN_PROGRESS') ||
    (morningTrip?.status === 'COMPLETED' ? eveningTrip : morningTrip) ||
    trips[0];

  const activeTripStatusLabel =
    activeOrNextTrip?.status === 'IN_PROGRESS'
      ? 'In Progress'
      : activeOrNextTrip?.status === 'COMPLETED'
      ? 'Completed'
      : 'Scheduled';

  const alertsCount = dashboard?.activeAlerts || 0;

  // Strictly the 4 Required Mobile KPIs (Bus Number & Vehicle stay in Welcome Banner; Evening Trip stays in Today's Schedule)
  const requiredKpis = [
    {
      id: 'route',
      label: "Today's Route",
      value: dashboard?.routeName || '--',
      subtitle: dashboard?.routeCode
        ? `${dashboard.routeCode}${dashboard?.distanceKm ? ` • ${dashboard.distanceKm} km` : ''}`
        : 'Route assignment',
      icon: 'map-outline',
      color: colors.primary,
      onPress: () => navigation.navigate('DriverRoute'),
    },
    {
      id: 'students',
      label: 'Students Assigned',
      value: String(dashboard?.totalStudents ?? 0),
      subtitle: `${dashboard?.pickedUpCount ?? 0} Picked Up • ${dashboard?.pendingCount ?? 0} Pending`,
      icon: 'people-outline',
      color: colors.success,
      onPress: () => navigation.navigate('DriverStudentsTab'),
    },
    {
      id: 'trip',
      label: activeOrNextTrip?.type === 'EVENING' ? 'Evening Trip' : 'Morning Trip',
      value: activeTripStatusLabel,
      subtitle: activeOrNextTrip?.startTimeLabel || activeOrNextTrip?.scheduledTime || '--',
      icon: activeOrNextTrip?.type === 'EVENING' ? 'moon-outline' : 'sunny-outline',
      color: colors.warning,
      onPress: () => navigation.navigate('DriverTripsTab'),
    },
    {
      id: 'gps',
      label: 'GPS Status',
      value: dashboard?.gpsStatus || 'Offline',
      subtitle:
        alertsCount > 0
          ? `${alertsCount} Active Alert${alertsCount > 1 ? 's' : ''}`
          : dashboard?.gpsSubtitle || 'Awaiting telemetry',
      icon: 'navigate-outline',
      color: alertsCount > 0 ? colors.danger : colors.success,
      onPress: () => navigation.navigate('DriverGps'),
    },
  ];

  const ctaTitle =
    activeOrNextTrip?.status === 'IN_PROGRESS'
      ? `${activeOrNextTrip.tripName} In Progress`
      : morningTrip?.status === 'COMPLETED'
      ? 'Ready for Evening Drop?'
      : 'Ready to Start Morning Pickup?';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Welcome Banner (Consolidates Driver ID, Bus Number, Vehicle Model, Attendant & Shift) */}
      <Card style={styles.bannerCard} padding={spacing.lg}>
        <View style={styles.bannerTop}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitials}>
              {(dashboard?.driverName || user?.name || 'DR')
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </Text>
          </View>
          <View style={styles.bannerInfo}>
            <View style={styles.badgeRow}>
              <Text style={styles.crewTag}>Certified Transport Crew</Text>
            </View>
            <Text style={styles.driverName}>
              {dashboard?.driverName || user?.name || 'Driver'}
            </Text>
            <Text style={styles.driverIdText}>
              Driver - {dashboard?.driverId || user?.identifier || '--'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('DriverNotifications')}
            style={styles.bellBtn}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.white} />
            {alertsCount > 0 && <View style={styles.dotBadge} />}
          </TouchableOpacity>
        </View>

        <View style={styles.assignmentStrip}>
          <Text style={styles.assignmentText}>
            {dashboard?.assignedVehicle || '--'}
            {dashboard?.vehicleModel ? ` (${dashboard.vehicleModel})` : ''}
          </Text>
          <Text style={styles.crewMetaText}>
            Attendant: {dashboard?.attendantName || '--'} • Shift: {dashboard?.shift || '--'}
          </Text>
        </View>
      </Card>

      {/* 4 Required Mobile KPI Cards (2x2 Grid) */}
      <View style={styles.kpiGrid}>
        {requiredKpis.map((kpi) => (
          <Card
            key={kpi.id}
            style={styles.kpiCard}
            padding={spacing.md}
            onPress={kpi.onPress}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: kpi.color + '20' }]}>
              <Ionicons name={kpi.icon} size={20} color={kpi.color} />
            </View>
            <Text style={styles.kpiLabel}>{kpi.label}</Text>
            <Text style={styles.kpiValue} numberOfLines={1}>
              {kpi.value}
            </Text>
            <Text style={styles.kpiSub} numberOfLines={1}>
              {kpi.subtitle}
            </Text>
          </Card>
        ))}
      </View>

      {/* Pre-Trip CTA Banner */}
      <Card style={styles.ctaCard} padding={spacing.md}>
        <View style={styles.ctaRow}>
          <View style={styles.ctaIcon}>
            <Ionicons name="bus" size={22} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.ctaTitle}>{ctaTitle}</Text>
            <Text style={styles.ctaSub}>
              Ensure pre-trip safety checklist is verified before starting.
            </Text>
          </View>
        </View>
        <Button
          title="Trips Management"
          variant="primary"
          size="sm"
          onPress={() => navigation.navigate('DriverTripsTab')}
          style={{ marginTop: spacing.sm }}
          icon={<Ionicons name="play-circle-outline" size={18} color={colors.white} />}
        />
      </Card>

      {/* Compact Daily Duty Punch */}
      <DutyCheckInCard
        attendance={attendance}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        loading={actionLoading}
      />

      {/* Today's Schedule */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today's Schedule</Text>
        <TouchableOpacity onPress={() => navigation.navigate('DriverTripsTab')}>
          <Text style={styles.linkText}>Open Trip Deck ›</Text>
        </TouchableOpacity>
      </View>

      {trips.map((trip) => {
        const badgeVariant =
          trip.status === 'IN_PROGRESS'
            ? 'success'
            : trip.status === 'COMPLETED'
            ? 'info'
            : 'warning';
        const badgeLabel =
          trip.status === 'IN_PROGRESS'
            ? 'In Progress'
            : trip.status === 'COMPLETED'
            ? 'Completed'
            : 'Scheduled';
        return (
          <Card
            key={trip.id}
            style={styles.scheduleCard}
            padding={spacing.md}
            onPress={() => navigation.navigate('DriverTripsTab')}
          >
            <View style={styles.scheduleRow}>
              <View style={{ flex: 1, marginRight: spacing.sm }}>
                <Text style={styles.scheduleTime}>{trip.scheduledTime}</Text>
                <Text style={styles.scheduleName}>{trip.tripName}</Text>
                <Text style={styles.scheduleMeta}>
                  {trip.routeName} • {trip.stopsCount || 4} Stops • {trip.studentsCount || 0} Students
                </Text>
              </View>
              <Badge text={badgeLabel} variant={badgeVariant} />
            </View>
          </Card>
        );
      })}

      {/* Upcoming Stops & Route Flow */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Upcoming Stops & Route Flow</Text>
        <TouchableOpacity onPress={() => navigation.navigate('DriverStudentsTab')}>
          <Text style={styles.linkText}>Pickup List ›</Text>
        </TouchableOpacity>
      </View>

      {stops.slice(0, 3).map((stop, idx) => (
        <Card
          key={stop.id || idx}
          style={styles.stopCard}
          padding={spacing.md}
          onPress={() => navigation.navigate('DriverRoute')}
        >
          <View style={styles.stopRow}>
            <View style={styles.stopOrder}>
              <Text style={styles.stopOrderText}>{stop.order || idx + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.stopName}>{stop.name}</Text>
              <Text style={styles.stopTime}>{stop.time}</Text>
            </View>
            <Badge
              text={`${stop.studentsCount || 0} Students`}
              variant={stop.studentsCount > 0 ? 'info' : 'neutral'}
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
  bannerCard: {
    backgroundColor: colors.primary,
    marginBottom: spacing.md,
  },
  bannerTop: {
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
  avatarInitials: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.white,
  },
  bannerInfo: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  crewTag: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primaryLight,
    textTransform: 'uppercase',
  },
  driverName: {
    ...typography.title,
    color: colors.white,
    fontWeight: '700',
  },
  driverIdText: {
    fontSize: 12,
    color: colors.primaryLight,
  },
  bellBtn: {
    padding: spacing.xs,
    position: 'relative',
  },
  dotBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
  },
  assignmentStrip: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  assignmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.white,
  },
  crewMetaText: {
    fontSize: 12,
    color: colors.primaryLight,
    marginTop: 2,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  kpiCard: {
    width: '48.5%',
    marginBottom: spacing.sm,
  },
  kpiIconBox: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs + 2,
  },
  kpiLabel: {
    ...typography.caption,
    fontWeight: '600',
  },
  kpiValue: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  kpiSub: {
    ...typography.caption,
    marginTop: 2,
  },
  ctaCard: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary + '30',
    marginBottom: spacing.md,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  ctaIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  ctaSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
  },
  linkText: {
    ...typography.caption,
    color: colors.secondary,
    fontWeight: '700',
  },
  scheduleCard: {
    marginBottom: spacing.xs + 2,
  },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scheduleTime: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondary,
  },
  scheduleName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginTop: 2,
  },
  scheduleMeta: {
    ...typography.caption,
    marginTop: 2,
  },
  stopCard: {
    marginBottom: spacing.xs + 2,
  },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stopOrder: {
    width: 30,
    height: 30,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  stopOrderText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  stopName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  stopTime: {
    ...typography.caption,
  },
});
