import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { useNonTeaching } from '../features/nonTeaching/context/NonTeachingContext';
import { useAuth } from '../context/AuthContext';
import OptionSheetModal from '../features/nonTeaching/components/OptionSheetModal';
import NonTeachingHomeScreen from '../features/nonTeaching/screens/NonTeachingHomeScreen';
import NonTeachingTasksScreen from '../features/nonTeaching/screens/NonTeachingTasksScreen';
import NonTeachingMyAttendanceScreen from '../features/nonTeaching/screens/NonTeachingMyAttendanceScreen';
import NonTeachingLeaveScreen from '../features/nonTeaching/screens/NonTeachingLeaveScreen';
import NonTeachingProfileScreen from '../features/nonTeaching/screens/NonTeachingProfileScreen';
import { colors, spacing, typography, borderRadius } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

const DRAWER_GROUPS = [
  {
    title: 'STAFF OVERVIEW',
    items: [
      { label: 'Dashboard', icon: 'home-outline', route: 'HomeTab', isTab: true },
      { label: 'Circulars & Notices', icon: 'megaphone-outline', route: 'NonTeachingAnnouncements', isTab: false },
      { label: 'Alerts & Notifications', icon: 'notifications-outline', route: 'NonTeachingNotifications', isTab: false, showBadge: true },
    ],
  },
  {
    title: 'MY WORKPLACE',
    items: [
      { label: 'My Attendance & Shift', icon: 'finger-print-outline', route: 'AttendanceTab', isTab: true },
      { label: 'Leave Management', icon: 'calendar-outline', route: 'LeaveTab', isTab: true },
      { label: 'Work Orders & Tasks', icon: 'list-outline', route: 'TasksTab', isTab: true },
      { label: 'Salary & Payslips', icon: 'wallet-outline', route: 'NonTeachingPayslips', isTab: false },
      { label: 'Campus Canteen & Wallet', icon: 'restaurant-outline', route: 'NonTeachingCanteen', isTab: false },
    ],
  },
  {
    title: 'OPERATIONS & HELP',
    items: [
      { label: 'Department Portal', icon: 'business-outline', route: 'NonTeachingDepartment', isTab: false },
      { label: 'Help & Support Desk', icon: 'help-buoy-outline', route: 'NonTeachingSupport', isTab: false },
      { label: 'Front Desk & Enquiries', icon: 'call-outline', route: 'NonTeachingEnquiries', isTab: false },
    ],
  },
  {
    title: 'ACCOUNT',
    items: [
      { label: 'My Profile', icon: 'person-circle-outline', route: 'ProfileTab', isTab: true },
      { label: 'Settings & Security', icon: 'settings-outline', route: 'NonTeachingSettings', isTab: false },
    ],
  },
];

function NonTeachingBottomTabs({ onLogout }) {
  const { unreadNotifications } = useNonTeaching();

  return (
    <Tab.Navigator
      initialRouteName="HomeTab"
      screenOptions={({ navigation, route }) => ({
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          height: 64,
          paddingBottom: 9,
          paddingTop: 7,
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        headerStyle: { backgroundColor: colors.primary, elevation: 0, shadowOpacity: 0 },
        headerShadowVisible: false,
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 17 },
        headerLeft: () => (
          <TouchableOpacity
            onPress={() => navigation.getParent()?.openDrawer()}
            style={{ marginLeft: 14, padding: 4 }}
          >
            <Ionicons name="menu" size={24} color={colors.white} />
          </TouchableOpacity>
        ),
        headerRight: () => (
          <TouchableOpacity
            onPress={() => navigation.navigate('NonTeachingNotifications')}
            style={{ marginRight: 14, padding: 4, position: 'relative' }}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.white} />
            {unreadNotifications > 0 ? (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ),
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'home-outline';
          if (route.name === 'HomeTab') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'TasksTab') iconName = focused ? 'list' : 'list-outline';
          else if (route.name === 'AttendanceTab') iconName = focused ? 'finger-print' : 'finger-print-outline';
          else if (route.name === 'LeaveTab') iconName = focused ? 'calendar' : 'calendar-outline';
          else if (route.name === 'ProfileTab') iconName = focused ? 'person-circle' : 'person-circle-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={NonTeachingHomeScreen}
        options={{ title: 'Dashboard', tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="TasksTab"
        component={NonTeachingTasksScreen}
        options={{ title: 'Work Orders & Tasks', tabBarLabel: 'Tasks' }}
      />
      <Tab.Screen
        name="AttendanceTab"
        component={NonTeachingMyAttendanceScreen}
        options={{ title: 'My Attendance & Shift', tabBarLabel: 'Attendance' }}
      />
      <Tab.Screen
        name="LeaveTab"
        component={NonTeachingLeaveScreen}
        options={{ title: 'Leave Management', tabBarLabel: 'Leave' }}
      />
      <Tab.Screen
        name="ProfileTab"
        options={{ title: 'Staff Profile', tabBarLabel: 'Profile' }}
      >
        {(props) => <NonTeachingProfileScreen {...props} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function NonTeachingDrawerContent({ navigation, onLogout }) {
  const {
    profile,
    campuses,
    selectedCampus,
    setSelectedCampus,
    unreadNotifications,
  } = useNonTeaching();
  const { user, logout } = useAuth();
  const [campusSheetOpen, setCampusSheetOpen] = useState(false);

  const displayName =
    profile?.fullName ||
    profile?.name ||
    user?.name ||
    'Non-Teaching Staff';
  const roleLine = `${profile?.designation || 'Office Assistant'} • ${profile?.department || 'Administration'}`;
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'NT';

  const handlePressItem = (item) => {
    navigation.closeDrawer();
    if (item.isTab) {
      navigation.navigate('NonTeachingTabs', { screen: item.route });
    } else {
      navigation.navigate(item.route);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'End your Non-Teaching Portal session?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          if (typeof onLogout === 'function') onLogout();
          else logout();
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.card }}>
      <DrawerContentScrollView contentContainerStyle={{ paddingTop: 0 }}>
        <View style={styles.drawerHeader}>
          <View style={styles.drawerHeaderTop}>
            <View style={styles.drawerAvatar}>
              <Text style={styles.drawerAvatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.drawerName} numberOfLines={1}>{displayName}</Text>
              <Text style={styles.drawerRole} numberOfLines={1}>{roleLine}</Text>
              <Text style={styles.drawerEmpId}>ID: {profile?.employeeId || user?.identifier || '--'}</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.contextPill} onPress={() => setCampusSheetOpen(true)}>
            <Ionicons name="location-outline" size={14} color={colors.white} />
            <Text style={styles.contextPillText} numberOfLines={1}>
              {selectedCampus?.name || profile?.campusName || 'Main Campus (HQ)'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.menuBody}>
          {DRAWER_GROUPS.map((group) => (
            <View key={group.title} style={styles.groupBlock}>
              <Text style={styles.groupTitle}>{group.title}</Text>
              {group.items.map((item) => (
                <TouchableOpacity
                  key={item.route}
                  style={styles.menuRow}
                  onPress={() => handlePressItem(item)}
                >
                  <Ionicons name={item.icon} size={20} color={colors.primary} />
                  <Text style={styles.menuLabel} numberOfLines={1}>{item.label}</Text>
                  {item.showBadge && unreadNotifications > 0 ? (
                    <View style={styles.drawerBadge}>
                      <Text style={styles.drawerBadgeText}>{unreadNotifications}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>
      </DrawerContentScrollView>

      <View style={styles.drawerFooter}>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <OptionSheetModal
        visible={campusSheetOpen}
        title="Switch Active Campus"
        options={campuses.map((c) => ({ label: c.name, subtitle: c.code, value: c.id, raw: c }))}
        selectedValue={selectedCampus?.id}
        onSelect={(item) => setSelectedCampus(item.raw)}
        onClose={() => setCampusSheetOpen(false)}
        searchable={false}
      />
    </View>
  );
}

export default function NonTeachingNavigator({ onLogout }) {
  return (
    <Drawer.Navigator
      screenOptions={{ headerShown: false, drawerType: 'front' }}
      drawerContent={(props) => <NonTeachingDrawerContent {...props} onLogout={onLogout} />}
    >
      <Drawer.Screen name="NonTeachingTabs">
        {() => <NonTeachingBottomTabs onLogout={onLogout} />}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  bellBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: { color: colors.white, fontSize: 10, fontWeight: '700' },
  drawerHeader: {
    backgroundColor: colors.primary,
    paddingTop: 48,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
  },
  drawerHeaderTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  drawerAvatar: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  drawerAvatarText: { color: colors.white, fontWeight: '800', fontSize: 18 },
  drawerName: { ...typography.subtitle, color: colors.white, fontSize: 16 },
  drawerRole: { ...typography.caption, color: colors.primaryLight },
  drawerEmpId: { ...typography.caption, color: 'rgba(255,255,255,0.75)', fontSize: 11, marginTop: 2 },
  contextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: borderRadius.md,
  },
  contextPillText: { flex: 1, color: colors.white, fontSize: 12, fontWeight: '600' },
  menuBody: { paddingVertical: spacing.md - 4, paddingHorizontal: spacing.sm },
  groupBlock: { marginBottom: spacing.md },
  groupTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.8,
    paddingHorizontal: spacing.sm + 2,
    marginBottom: 6,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: 11,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: borderRadius.md,
    marginBottom: 2,
  },
  menuLabel: { ...typography.body, fontSize: 14, fontWeight: '600', color: colors.text, flex: 1 },
  drawerBadge: {
    backgroundColor: colors.danger,
    borderRadius: borderRadius.full,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  drawerBadgeText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  drawerFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.md,
    backgroundColor: colors.card,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
  },
  logoutText: { ...typography.body, fontWeight: '700', color: colors.danger },
});
