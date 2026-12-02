import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import DriverHomeScreen from '../features/driver/screens/DriverHomeScreen';
import DriverTripsScreen from '../features/driver/screens/DriverTripsScreen';
import DriverStudentsScreen from '../features/driver/screens/DriverStudentsScreen';
import DriverRouteScreen from '../features/driver/screens/DriverRouteScreen';
import DriverGpsScreen from '../features/driver/screens/DriverGpsScreen';
import DriverAttendanceScreen from '../features/driver/screens/DriverAttendanceScreen';
import DriverLeaveScreen from '../features/driver/screens/DriverLeaveScreen';
import DriverPayslipsScreen from '../features/driver/screens/DriverPayslipsScreen';
import DriverReportsScreen from '../features/driver/screens/DriverReportsScreen';
import DriverHolidaysScreen from '../features/driver/screens/DriverHolidaysScreen';
import DriverNotificationsScreen from '../features/driver/screens/DriverNotificationsScreen';
import DriverProfileSettingsScreen from '../features/driver/screens/DriverProfileSettingsScreen';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, borderRadius } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

function DriverBottomTabs() {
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
          let iconName = 'home-outline';
          if (route.name === 'DriverHomeTab') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'DriverTripsTab') {
            iconName = focused ? 'bus' : 'bus-outline';
          } else if (route.name === 'DriverStudentsTab') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'DriverProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="DriverHomeTab"
        component={DriverHomeScreen}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="DriverTripsTab"
        component={DriverTripsScreen}
        options={{ tabBarLabel: "Today's Trips" }}
      />
      <Tab.Screen
        name="DriverStudentsTab"
        component={DriverStudentsScreen}
        options={{ tabBarLabel: 'Manifest' }}
      />
      <Tab.Screen
        name="DriverProfileTab"
        component={DriverProfileSettingsScreen}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}

const DRAWER_SECTIONS = [
  {
    header: 'DAILY OPERATIONS',
    items: [
      { name: 'DriverDashboard', label: 'Dashboard', icon: 'grid-outline' },
      { name: 'DriverTripsDrawer', label: "Today's Trips", icon: 'bus-outline' },
      { name: 'DriverRouteDrawer', label: 'My Route & Stops', icon: 'map-outline' },
      { name: 'DriverGpsDrawer', label: 'Live Navigation', icon: 'navigate-outline' },
      { name: 'DriverStudentsDrawer', label: 'Student Manifest', icon: 'people-outline' },
    ],
  },
  {
    header: 'MY WORKSPACE',
    items: [
      { name: 'DriverAttendanceDrawer', label: 'My Attendance', icon: 'time-outline' },
      { name: 'DriverLeaveDrawer', label: 'Leave Management', icon: 'calendar-outline' },
      { name: 'DriverPayslipsDrawer', label: 'My Payslips', icon: 'wallet-outline' },
      { name: 'DriverReportsDrawer', label: 'Trip Reports', icon: 'bar-chart-outline' },
      { name: 'DriverHolidaysDrawer', label: 'Holidays', icon: 'sunny-outline' },
      { name: 'DriverNotificationsDrawer', label: 'Alerts & Notices', icon: 'notifications-outline' },
    ],
  },
  {
    header: 'ACCOUNT',
    items: [
      { name: 'DriverProfileDrawer', label: 'Driver Profile & Settings', icon: 'person-outline' },
    ],
  },
];

function CustomDriverDrawerContent(props) {
  const { state, navigation } = props;
  const { user, logout } = useAuth();
  const activeRouteName = state.routes[state.index]?.name;

  const displayName = user?.name || 'PENETI RAJESH';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Driver Portal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View style={styles.drawerWrapper}>
      <View style={styles.drawerHeader}>
        <View style={styles.brandIcon}>
          <Ionicons name="bus" size={22} color={colors.white} />
        </View>
        <View>
          <Text style={styles.brandTitle}>DRIVER PORTAL</Text>
          <Text style={styles.brandSub}>Transport Management</Text>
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
              {user?.identifier || 'MNT0030'} • AP39AU2653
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

export default function DriverNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDriverDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Drawer.Screen
        name="DriverDashboard"
        component={DriverBottomTabs}
        options={{ title: 'Driver Dashboard' }}
      />
      <Drawer.Screen
        name="DriverTripsDrawer"
        component={DriverTripsScreen}
        options={{ title: "Today's Trips" }}
      />
      <Drawer.Screen
        name="DriverRouteDrawer"
        component={DriverRouteScreen}
        options={{ title: 'My Route & Stops' }}
      />
      <Drawer.Screen
        name="DriverGpsDrawer"
        component={DriverGpsScreen}
        options={{ title: 'Live Navigation' }}
      />
      <Drawer.Screen
        name="DriverStudentsDrawer"
        component={DriverStudentsScreen}
        options={{ title: 'Student Manifest' }}
      />
      <Drawer.Screen
        name="DriverAttendanceDrawer"
        component={DriverAttendanceScreen}
        options={{ title: 'My Attendance' }}
      />
      <Drawer.Screen
        name="DriverLeaveDrawer"
        component={DriverLeaveScreen}
        options={{ title: 'Leave Management' }}
      />
      <Drawer.Screen
        name="DriverPayslipsDrawer"
        component={DriverPayslipsScreen}
        options={{ title: 'My Payslips' }}
      />
      <Drawer.Screen
        name="DriverReportsDrawer"
        component={DriverReportsScreen}
        options={{ title: 'Trip Reports' }}
      />
      <Drawer.Screen
        name="DriverHolidaysDrawer"
        component={DriverHolidaysScreen}
        options={{ title: 'Holidays' }}
      />
      <Drawer.Screen
        name="DriverNotificationsDrawer"
        component={DriverNotificationsScreen}
        options={{ title: 'Alerts & Notices' }}
      />
      <Drawer.Screen
        name="DriverProfileDrawer"
        component={DriverProfileSettingsScreen}
        options={{ title: 'Driver Profile & Settings' }}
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
    fontSize: 15,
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
