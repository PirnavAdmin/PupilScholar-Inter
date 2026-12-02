import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import TransportDashboardScreen from '../features/transport-manager/screens/TransportDashboardScreen';
import FleetVehiclesScreen from '../features/transport-manager/screens/FleetVehiclesScreen';
import DriversAttendantsScreen from '../features/transport-manager/screens/DriversAttendantsScreen';
import RoutesStopsScreen from '../features/transport-manager/screens/RoutesStopsScreen';
import AssignmentsScreen from '../features/transport-manager/screens/AssignmentsScreen';
import OperationsTripsGpsScreen from '../features/transport-manager/screens/OperationsTripsGpsScreen';
import TransportReportsScreen from '../features/transport-manager/screens/TransportReportsScreen';
import TransportAttendanceScreen from '../features/transport-manager/screens/TransportAttendanceScreen';
import TransportLeaveScreen from '../features/transport-manager/screens/TransportLeaveScreen';
import TransportPayslipsScreen from '../features/transport-manager/screens/TransportPayslipsScreen';
import TransportHolidaysScreen from '../features/transport-manager/screens/TransportHolidaysScreen';
import TransportSettingsScreen from '../features/transport-manager/screens/TransportSettingsScreen';
import TransportProfileScreen from '../features/transport-manager/screens/TransportProfileScreen';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, borderRadius } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

function TransportManagerBottomTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false, // Drawer renders the unified top bar
        tabBarActiveTintColor: colors.success, // #28a745
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'grid-outline';
          if (route.name === 'TMOverviewTab') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'TMFleetTab') {
            iconName = focused ? 'bus' : 'bus-outline';
          } else if (route.name === 'TMOperationsTab') {
            iconName = focused ? 'navigate' : 'navigate-outline';
          } else if (route.name === 'TMProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="TMOverviewTab"
        component={TransportDashboardScreen}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="TMFleetTab"
        component={FleetVehiclesScreen}
        options={{ tabBarLabel: 'Setup & Fleet' }}
      />
      <Tab.Screen
        name="TMOperationsTab"
        component={OperationsTripsGpsScreen}
        options={{ tabBarLabel: 'Operations' }}
      />
      <Tab.Screen
        name="TMProfileTab"
        component={TransportProfileScreen}
        options={{ tabBarLabel: 'My Profile' }}
      />
    </Tab.Navigator>
  );
}

const DRAWER_SECTIONS = [
  {
    header: 'MAIN',
    items: [
      { name: 'TMDashboard', label: 'Dashboard', icon: 'grid-outline' },
      { name: 'TMProfileDrawer', label: 'My Profile', icon: 'person-outline' },
    ],
  },
  {
    header: 'TRANSPORT OPERATIONS',
    items: [
      { name: 'TMFleetDrawer', label: 'Setup (Vehicles & Maint)', icon: 'construct-outline' },
      { name: 'TMDriversDrawer', label: 'Drivers & Attendants', icon: 'id-card-outline' },
      { name: 'TMRoutesDrawer', label: 'Routes & Stops', icon: 'map-outline' },
      { name: 'TMAssignmentsDrawer', label: 'Vehicle & Student Assign', icon: 'git-compare-outline' },
      { name: 'TMOperationsDrawer', label: 'Operations (Trips & GPS)', icon: 'bus-outline' },
      { name: 'TMReportsDrawer', label: 'Reports', icon: 'bar-chart-outline' },
    ],
  },
  {
    header: 'HR & FINANCE',
    items: [
      { name: 'TMAttendanceDrawer', label: 'My Attendance', icon: 'time-outline' },
      { name: 'TMLeaveDrawer', label: 'Staff Leave', icon: 'calendar-outline' },
      { name: 'TMPayslipsDrawer', label: 'Salary & Payslips', icon: 'wallet-outline' },
      { name: 'TMHolidaysDrawer', label: 'Holidays', icon: 'sunny-outline' },
    ],
  },
  {
    header: 'ADMINISTRATION',
    items: [
      { name: 'TMSettingsDrawer', label: 'Settings', icon: 'settings-outline' },
    ],
  },
];

function CustomTransportDrawerContent(props) {
  const { state, navigation } = props;
  const { user, logout } = useAuth();
  const activeRouteName = state.routes[state.index]?.name;

  const displayName = user?.name || 'Transport Manager';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of Transport Manager Portal?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: logout },
      ]
    );
  };

  return (
    <View style={styles.drawerWrapper}>
      <View style={styles.drawerHeader}>
        <View style={styles.brandIcon}>
          <Ionicons name="git-network" size={22} color={colors.white} />
        </View>
        <View>
          <Text style={styles.brandTitle}>TRANSPORT MANAGER</Text>
          <Text style={styles.brandSub}>{user?.campusName || 'Fleet Administration'}</Text>
        </View>
      </View>

      <DrawerContentScrollView
        {...props}
        contentContainerStyle={styles.scrollContent}
      >
        {DRAWER_SECTIONS.map((section) => (
          <View key={section.header} style={styles.sectionBlock}>
            <Text style={styles.sectionHeader}>{section.header}</Text>
            {section.items.map((item) => {
              const isActive = activeRouteName === item.name;
              return (
                <TouchableOpacity
                  key={item.name}
                  activeOpacity={0.75}
                  onPress={() => navigation.navigate(item.name)}
                  style={[
                    styles.drawerItem,
                    isActive && styles.drawerItemActive,
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={20}
                    color={isActive ? colors.white : colors.textSecondary}
                    style={{ marginRight: spacing.sm + 4 }}
                  />
                  <Text
                    style={[
                      styles.drawerItemLabel,
                      isActive && styles.drawerItemLabelActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </DrawerContentScrollView>

      <View style={styles.drawerFooter}>
        <View style={styles.footerProfile}>
          <View style={styles.footerAvatar}>
            <Text style={styles.footerInitials}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.footerName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.footerMeta} numberOfLines={1}>
              Transport Manager • {user?.identifier || '--'}
            </Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleSignOut} style={styles.signOutBtn}>
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function TransportManagerNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomTransportDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Drawer.Screen
        name="TMDashboard"
        component={TransportManagerBottomTabs}
        options={{ title: 'Transport Overview' }}
      />
      <Drawer.Screen
        name="TMProfileDrawer"
        component={TransportProfileScreen}
        options={{ title: 'My Profile' }}
      />
      <Drawer.Screen
        name="TMFleetDrawer"
        component={FleetVehiclesScreen}
        options={{ title: 'Fleet & Maintenance' }}
      />
      <Drawer.Screen
        name="TMDriversDrawer"
        component={DriversAttendantsScreen}
        options={{ title: 'Drivers & Attendants' }}
      />
      <Drawer.Screen
        name="TMRoutesDrawer"
        component={RoutesStopsScreen}
        options={{ title: 'Routes & Stops' }}
      />
      <Drawer.Screen
        name="TMAssignmentsDrawer"
        component={AssignmentsScreen}
        options={{ title: 'Transport Assignments' }}
      />
      <Drawer.Screen
        name="TMOperationsDrawer"
        component={OperationsTripsGpsScreen}
        options={{ title: 'Operations (Trips & GPS)' }}
      />
      <Drawer.Screen
        name="TMReportsDrawer"
        component={TransportReportsScreen}
        options={{ title: 'Transport Reports' }}
      />
      <Drawer.Screen
        name="TMAttendanceDrawer"
        component={TransportAttendanceScreen}
        options={{ title: 'My Attendance' }}
      />
      <Drawer.Screen
        name="TMLeaveDrawer"
        component={TransportLeaveScreen}
        options={{ title: 'Staff Leave' }}
      />
      <Drawer.Screen
        name="TMPayslipsDrawer"
        component={TransportPayslipsScreen}
        options={{ title: 'Salary & Payslips' }}
      />
      <Drawer.Screen
        name="TMHolidaysDrawer"
        component={TransportHolidaysScreen}
        options={{ title: 'Holidays' }}
      />
      <Drawer.Screen
        name="TMSettingsDrawer"
        component={TransportSettingsScreen}
        options={{ title: 'Settings' }}
      />
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  drawerWrapper: {
    flex: 1,
    backgroundColor: colors.white,
  },
  drawerHeader: {
    backgroundColor: colors.primary,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
  },
  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
  brandSub: {
    fontSize: 11,
    color: colors.primaryLight,
  },
  scrollContent: {
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  sectionBlock: {
    marginBottom: spacing.md,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.xs,
    letterSpacing: 0.5,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: borderRadius.md,
    marginBottom: 2,
  },
  drawerItemActive: {
    backgroundColor: colors.primary,
  },
  drawerItemLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  drawerItemLabelActive: {
    color: colors.white,
  },
  drawerFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.md,
    backgroundColor: colors.surface,
  },
  footerProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  footerAvatar: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerInitials: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
  footerName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  footerMeta: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.xs + 2,
  },
  signOutText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.danger,
  },
});
