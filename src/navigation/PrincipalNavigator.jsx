import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import PrincipalHomeScreen from '../features/principal/screens/PrincipalHomeScreen';
import PrincipalAttendanceScreen from '../features/principal/screens/PrincipalAttendanceScreen';
import PrincipalStudentsStaffScreen from '../features/principal/screens/PrincipalStudentsStaffScreen';
import PrincipalStaffLeaveScreen from '../features/principal/screens/PrincipalStaffLeaveScreen';
import PrincipalExamsResultsScreen from '../features/principal/screens/PrincipalExamsResultsScreen';
import PrincipalFeesReportsScreen from '../features/principal/screens/PrincipalFeesReportsScreen';
import PrincipalNoticesScreen from '../features/principal/screens/PrincipalNoticesScreen';
import PrincipalProfileSettingsScreen from '../features/principal/screens/PrincipalProfileSettingsScreen';
import {
  PRINCIPAL_TEAL,
  PRINCIPAL_TEAL_DARK,
  PRINCIPAL_TEAL_LIGHT,
} from '../features/principal/services/principalApi';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, borderRadius } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

function PrincipalBottomTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: PRINCIPAL_TEAL,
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
          if (route.name === 'PrincipalHomeTab') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'PrincipalAttendanceTab') {
            iconName = focused ? 'checkmark-circle' : 'checkmark-circle-outline';
          } else if (route.name === 'PrincipalLeavesTab') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'PrincipalNoticesTab') {
            iconName = focused ? 'megaphone' : 'megaphone-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="PrincipalHomeTab"
        component={PrincipalHomeScreen}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="PrincipalAttendanceTab"
        component={PrincipalAttendanceScreen}
        options={{ tabBarLabel: 'Attendance' }}
      />
      <Tab.Screen
        name="PrincipalLeavesTab"
        component={PrincipalStaffLeaveScreen}
        options={{ tabBarLabel: 'Approvals' }}
      />
      <Tab.Screen
        name="PrincipalNoticesTab"
        component={PrincipalNoticesScreen}
        options={{ tabBarLabel: 'Notices' }}
      />
    </Tab.Navigator>
  );
}

const DRAWER_SECTIONS = [
  {
    header: 'OVERVIEW',
    items: [
      { name: 'PrincipalDashboard', label: 'Dashboard', icon: 'grid-outline' },
    ],
  },
  {
    header: 'ACADEMIC & STUDENTS',
    items: [
      { name: 'PrincipalStudentsStaffDrawer', label: 'Students & Staff', icon: 'people-outline' },
      { name: 'PrincipalAttendanceDrawer', label: 'Attendance Snapshot', icon: 'checkmark-circle-outline' },
      { name: 'PrincipalExamsDrawer', label: 'Exams & Results', icon: 'ribbon-outline' },
    ],
  },
  {
    header: 'STAFF & GOVERNANCE',
    items: [
      { name: 'PrincipalLeavesDrawer', label: 'Leave Approvals', icon: 'calendar-outline' },
      { name: 'PrincipalNoticesDrawer', label: 'Notices & Circulars', icon: 'megaphone-outline' },
    ],
  },
  {
    header: 'FINANCE & REPORTS',
    items: [
      { name: 'PrincipalFeesReportsDrawer', label: 'Fees & Reports', icon: 'bar-chart-outline' },
    ],
  },
  {
    header: 'ACCOUNT',
    items: [
      { name: 'PrincipalProfileDrawer', label: 'Profile & Settings', icon: 'person-outline' },
    ],
  },
];

function CustomPrincipalDrawerContent(props) {
  const { state, navigation } = props;
  const { user, logout } = useAuth();
  const activeRouteName = state.routes[state.index]?.name;

  const displayName = user?.name || 'Principal';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Principal Portal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View style={styles.drawerWrapper}>
      <View style={styles.drawerHeader}>
        <View style={styles.brandIcon}>
          <Ionicons name="ribbon" size={22} color={colors.white} />
        </View>
        <View>
          <Text style={styles.brandTitle}>PRINCIPAL PORTAL</Text>
          <Text style={styles.brandSub}>{user?.campusName || 'Executive Campus Head'}</Text>
        </View>
      </View>

      <DrawerContentScrollView {...props} contentContainerStyle={styles.scrollContent}>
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
                  style={[styles.drawerItem, isActive && styles.drawerItemActive]}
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
              Principal • Pirnav College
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

export default function PrincipalNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomPrincipalDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: PRINCIPAL_TEAL },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Drawer.Screen
        name="PrincipalDashboard"
        component={PrincipalBottomTabs}
        options={{ title: 'Principal Dashboard' }}
      />
      <Drawer.Screen
        name="PrincipalStudentsStaffDrawer"
        component={PrincipalStudentsStaffScreen}
        options={{ title: 'Students & Staff' }}
      />
      <Drawer.Screen
        name="PrincipalAttendanceDrawer"
        component={PrincipalAttendanceScreen}
        options={{ title: 'Campus Attendance' }}
      />
      <Drawer.Screen
        name="PrincipalExamsDrawer"
        component={PrincipalExamsResultsScreen}
        options={{ title: 'Examinations & Results' }}
      />
      <Drawer.Screen
        name="PrincipalLeavesDrawer"
        component={PrincipalStaffLeaveScreen}
        options={{ title: 'Leave Approvals' }}
      />
      <Drawer.Screen
        name="PrincipalNoticesDrawer"
        component={PrincipalNoticesScreen}
        options={{ title: 'Notices & Announcements' }}
      />
      <Drawer.Screen
        name="PrincipalFeesReportsDrawer"
        component={PrincipalFeesReportsScreen}
        options={{ title: 'Fees & Executive Reports' }}
      />
      <Drawer.Screen
        name="PrincipalProfileDrawer"
        component={PrincipalProfileSettingsScreen}
        options={{ title: 'Profile & Settings' }}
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
    backgroundColor: PRINCIPAL_TEAL,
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
    backgroundColor: PRINCIPAL_TEAL_DARK,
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
    color: PRINCIPAL_TEAL_LIGHT,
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
    backgroundColor: PRINCIPAL_TEAL,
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
    backgroundColor: PRINCIPAL_TEAL,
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
