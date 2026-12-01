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
import DutyCheckInCard from '../components/DutyCheckInCard';
import ActiveTripBanner from '../components/ActiveTripBanner';
import { driverApi } from '../services/driverApi';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function DriverHomeScreen({ navigation }) {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [trips, setTrips] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [dashRes, attRes, tripsRes] = await Promise.all([
        driverApi.getDashboard(),
        driverApi.getTodayAttendance(),
        driverApi.getTrips(),
      ]);
      setDashboard(dashRes.data);
      setAttendance(attRes.data);
      setTrips(Array.isArray(tripsRes.data) ? tripsRes.data : []);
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

  const handleStartTrip = async (trip) => {
    setActionLoading(true);
    try {
      await driverApi.startTrip(trip.id);
      await loadData();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndTrip = async (trip) => {
    setActionLoading(true);
    try {
      await driverApi.endTrip(trip.id);
      await loadData();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const activeTrip = trips.find((t) => t.status === 'IN_PROGRESS') || trips[0];

  const quickActions = [
    { id: 'trips', title: 'My Trips', subtitle: `${trips.length} Scheduled`, icon: 'bus-outline', color: colors.primary, screen: 'DriverTripsTab' },
    { id: 'students', title: 'Boarding List', subtitle: `${dashboard?.boardedCount || 0}/${dashboard?.totalStudents || 0} Boarded`, icon: 'people-outline', color: colors.success, screen: 'DriverStudentsTab' },
    { id: 'route', title: 'Route & Stops', subtitle: dashboard?.routeCode || 'R-04', icon: 'map-outline', color: colors.secondary, screen: 'DriverRoute' },
    { id: 'gps', title: 'Live GPS', subtitle: 'Broadcast Pos', icon: 'navigate-outline', color: colors.warning, screen: 'DriverGps' },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Driver Welcome Banner */}
      <Card style={styles.bannerCard} padding={spacing.lg}>
        <View style={styles.bannerTop}>
          <View style={styles.avatarCircle}>
            <Ionicons name="bus" size={28} color={colors.white} />
          </View>
          <View style={styles.bannerInfo}>
            <Text style={styles.welcomeLabel}>Driver Duty Portal</Text>
            <Text style={styles.driverName}>
              {dashboard?.driverName || user?.name || 'Driver'}
            </Text>
            <Text style={styles.vehicleInfo}>
              Vehicle: {dashboard?.assignedVehicle || 'AP-29-TB-4412'} • {dashboard?.routeCode || 'R-04'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('DriverNotifications')}
            style={styles.bellBtn}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.white} />
            {(dashboard?.unreadNotifications || 0) > 0 && (
              <View style={styles.dotBadge} />
            )}
          </TouchableOpacity>
        </View>
      </Card>

      {/* Duty Check-In / Check-Out Card */}
      <DutyCheckInCard
        attendance={attendance}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        loading={actionLoading}
      />

      {/* Current / Next Trip */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Active / Upcoming Trip</Text>
        <TouchableOpacity onPress={() => navigation.navigate('DriverTripsTab')}>
          <Text style={styles.linkText}>All Trips</Text>
        </TouchableOpacity>
      </View>

      <ActiveTripBanner
        trip={activeTrip}
        onStart={handleStartTrip}
        onEnd={handleEndTrip}
        loading={actionLoading}
      />

      {/* Quick Actions Grid */}
      <Text style={styles.sectionTitle}>Driver Tools</Text>
      <View style={styles.grid}>
        {quickActions.map((item) => (
          <Card
            key={item.id}
            style={styles.gridCard}
            padding={spacing.md}
            onPress={() => navigation.navigate(item.screen)}
          >
            <View style={[styles.iconBox, { backgroundColor: item.color + '20' }]}>
              <Ionicons name={item.icon} size={22} color={item.color} />
            </View>
            <Text style={styles.gridTitle}>{item.title}</Text>
            <Text style={styles.gridSub}>{item.subtitle}</Text>
          </Card>
        ))}
      </View>

      {/* Leave & Attendance Quick Link */}
      <Card
        style={styles.leaveCard}
        padding={spacing.md}
        onPress={() => navigation.navigate('DriverLeave')}
      >
        <View style={styles.leaveRow}>
          <View>
            <Text style={styles.leaveTitle}>Leave & Attendance History</Text>
            <Text style={styles.leaveSub}>Apply for leave or request punch regularization</Text>
          </View>
          <Badge text="Manage" variant="info" />
        </View>
      </Card>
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
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  bannerInfo: {
    flex: 1,
  },
  welcomeLabel: {
    fontSize: 12,
    color: colors.primaryLight,
  },
  driverName: {
    ...typography.title,
    color: colors.white,
    fontWeight: '700',
  },
  vehicleInfo: {
    fontSize: 12,
    color: colors.primaryLight,
    marginTop: 2,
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
    backgroundColor: colors.success,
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
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridCard: {
    width: '48.5%',
    marginBottom: spacing.sm,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  gridTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  gridSub: {
    ...typography.caption,
    marginTop: 2,
  },
  leaveCard: {
    marginTop: spacing.xs,
  },
  leaveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leaveTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  leaveSub: {
    ...typography.caption,
    marginTop: 2,
  },
});
