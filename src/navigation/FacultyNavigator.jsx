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
import { useFaculty } from '../features/faculty/context/FacultyContext';
import { useAuth } from '../context/AuthContext';
import AcademicContextModal from '../features/faculty/components/AcademicContextModal';
import FacultyHomeScreen from '../features/faculty/screens/FacultyHomeScreen';
import FacultyClassesTimetableScreen from '../features/faculty/screens/FacultyClassesTimetableScreen';
import FacultyStudentAttendanceScreen from '../features/faculty/screens/FacultyStudentAttendanceScreen';
import FacultyMarksScreen from '../features/faculty/screens/FacultyMarksScreen';
import FacultyProfileScreen from '../features/faculty/screens/FacultyProfileScreen';
import { colors, spacing, typography, borderRadius } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

const DRAWER_GROUPS = [
  {
    title: 'MAIN',
    items: [
      { label: 'Dashboard', icon: 'home-outline', route: 'HomeTab', isTab: true, requiresUnlock: true },
      { label: 'Alerts & Notifications', icon: 'notifications-outline', route: 'FacultyNotifications', isTab: false, requiresUnlock: false, showBadge: true },
    ],
  },
  {
    title: 'ACADEMICS',
    items: [
      { label: 'Classes & Timetable', icon: 'calendar-outline', route: 'ClassesTab', isTab: true, requiresUnlock: true },
      { label: 'Student Attendance', icon: 'checkbox-outline', route: 'AttendanceTab', isTab: true, requiresUnlock: true },
      { label: 'Marks Entry', icon: 'create-outline', route: 'MarksTab', isTab: true, requiresUnlock: true },
      { label: 'Exam & Invigilation Duties', icon: 'ribbon-outline', route: 'FacultyExamDuties', isTab: false, requiresUnlock: true },
    ],
  },
  {
    title: 'HR & FINANCE',
    items: [
      { label: 'My Attendance & Punch', icon: 'finger-print-outline', route: 'FacultyMyAttendance', isTab: false, requiresUnlock: true },
      { label: 'Staff Leave Requests', icon: 'briefcase-outline', route: 'FacultyLeave', isTab: false, requiresUnlock: true },
      { label: 'Salary & Payslips', icon: 'wallet-outline', route: 'FacultyPayslips', isTab: false, requiresUnlock: true },
      { label: 'Reimbursements & Claims', icon: 'receipt-outline', route: 'FacultyReimbursements', isTab: false, requiresUnlock: true },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      { label: 'Holiday Calendar', icon: 'sunny-outline', route: 'FacultyHolidays', isTab: false, requiresUnlock: false },
      { label: 'My Profile & Onboarding', icon: 'person-circle-outline', route: 'ProfileTab', isTab: true, requiresUnlock: false },
      { label: 'Settings & Security', icon: 'settings-outline', route: 'FacultySettings', isTab: false, requiresUnlock: false },
    ],
  },
];

function FacultyBottomTabs({ onLogout }) {
  const { isPortalUnlocked, unreadNotifications } = useFaculty();

  const blockLockedTab = (e) => {
    if (!isPortalUnlocked) {
      e.preventDefault();
      Alert.alert(
        'Onboarding Pending',
        'Complete and submit your profile first to unlock daily teaching modules.'
      );
    }
  };

  return (
    <Tab.Navigator
      initialRouteName={isPortalUnlocked ? 'HomeTab' : 'ProfileTab'}
      screenOptions={({ navigation, route }) => ({
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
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
            onPress={() => navigation.navigate('FacultyNotifications')}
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
          else if (route.name === 'ClassesTab') iconName = focused ? 'calendar' : 'calendar-outline';
          else if (route.name === 'AttendanceTab') iconName = focused ? 'checkbox' : 'checkbox-outline';
          else if (route.name === 'MarksTab') iconName = focused ? 'create' : 'create-outline';
          else if (route.name === 'ProfileTab') iconName = focused ? 'person-circle' : 'person-circle-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={FacultyHomeScreen}
        options={{ title: 'Dashboard', tabBarLabel: 'Home' }}
        listeners={{ tabPress: blockLockedTab }}
      />
      <Tab.Screen
        name="ClassesTab"
        component={FacultyClassesTimetableScreen}
        options={{ title: 'Classes & Timetable', tabBarLabel: 'Classes' }}
        listeners={{ tabPress: blockLockedTab }}
      />
      <Tab.Screen
        name="AttendanceTab"
        component={FacultyStudentAttendanceScreen}
        options={{ title: 'Student Attendance', tabBarLabel: 'Attendance' }}
        listeners={{ tabPress: blockLockedTab }}
      />
      <Tab.Screen
        name="MarksTab"
        component={FacultyMarksScreen}
        options={{ title: 'Marks Entry', tabBarLabel: 'Marks' }}
        listeners={{ tabPress: blockLockedTab }}
      />
      <Tab.Screen
        name="ProfileTab"
        options={{ title: 'Faculty Profile', tabBarLabel: 'Profile' }}
      >
        {(props) => <FacultyProfileScreen {...props} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function FacultyDrawerContent({ navigation, onLogout }) {
  const {
    profile,
    selectedCampus,
    selectedBoard,
    selectedAcademicYear,
    unreadNotifications,
    isPortalUnlocked,
  } = useFaculty();
  const { user, logout } = useAuth();
  const [contextOpen, setContextOpen] = useState(false);

  const displayName =
    profile?.fullName ||
    `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim() ||
    user?.name ||
    'Teaching Faculty';
  const roleLine = `${profile?.designation || 'Lecturer'} • ${profile?.department || 'Faculty'}`;
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'TF';

  const handlePressItem = (item) => {
    if (!isPortalUnlocked && item.requiresUnlock) {
      Alert.alert(
        'Module Locked',
        'Submit and verify your onboarding profile to unlock this module.'
      );
      return;
    }
    navigation.closeDrawer();
    if (item.isTab) {
      navigation.navigate('FacultyTabs', { screen: item.route });
    } else {
      navigation.navigate(item.route);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'End your Faculty Portal session?', [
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
        {/* Header Profile Card */}
        <View style={styles.drawerHeader}>
          <View style={styles.drawerHeaderTop}>
            <View style={styles.drawerAvatar}>
              <Text style={styles.drawerAvatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.drawerName} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.drawerRole} numberOfLines={1}>
                {roleLine}
              </Text>
              <Text style={styles.drawerEmpId}>
                ID: {profile?.employeeId || user?.identifier || '--'}
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.contextPill} onPress={() => setContextOpen(true)}>
            <Ionicons name="school-outline" size={14} color={colors.white} />
            <Text style={styles.contextPillText} numberOfLines={1}>
              {selectedCampus?.code || selectedCampus?.name || 'Main'} •{' '}
              {selectedBoard?.code || 'BIEAP'} • {selectedAcademicYear?.name || '2026-2027'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.white} />
          </TouchableOpacity>

          {!isPortalUnlocked ? (
            <View style={styles.lockNotice}>
              <Ionicons name="lock-closed" size={13} color={colors.warningLight} />
              <Text style={styles.lockNoticeText}>Onboarding pending verification</Text>
            </View>
          ) : null}
        </View>

        {/* Grouped Menu Sections */}
        <View style={styles.menuBody}>
          {DRAWER_GROUPS.map((group) => (
            <View key={group.title} style={styles.groupBlock}>
              <Text style={styles.groupTitle}>{group.title}</Text>
              {group.items.map((item) => {
                const locked = !isPortalUnlocked && item.requiresUnlock;
                return (
                  <TouchableOpacity
                    key={item.route}
                    style={[styles.menuRow, locked && styles.menuRowLocked]}
                    onPress={() => handlePressItem(item)}
                  >
                    <Ionicons
                      name={locked ? 'lock-closed-outline' : item.icon}
                      size={20}
                      color={locked ? colors.textMuted : colors.primary}
                    />
                    <Text
                      style={[styles.menuLabel, locked && { color: colors.textMuted }]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    {item.showBadge && unreadNotifications > 0 ? (
                      <View style={styles.drawerBadge}>
                        <Text style={styles.drawerBadgeText}>{unreadNotifications}</Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      </DrawerContentScrollView>

      {/* Sign Out Footer */}
      <View style={styles.drawerFooter}>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <AcademicContextModal visible={contextOpen} onClose={() => setContextOpen(false)} />
    </View>
  );
}

export default function FacultyNavigator({ onLogout }) {
  return (
    <Drawer.Navigator
      screenOptions={{ headerShown: false, drawerType: 'front' }}
      drawerContent={(props) => <FacultyDrawerContent {...props} onLogout={onLogout} />}
    >
      <Drawer.Screen name="FacultyTabs">
        {() => <FacultyBottomTabs onLogout={onLogout} />}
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
  lockNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs,
    backgroundColor: 'rgba(217,119,6,0.28)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  lockNoticeText: { color: colors.warningLight, fontSize: 11, fontWeight: '600' },
  menuBody: { paddingVertical: spacing.sm, paddingHorizontal: spacing.sm },
  groupBlock: { marginBottom: spacing.md },
  groupTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.7,
    paddingHorizontal: spacing.sm,
    marginBottom: 4,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
  },
  menuRowLocked: { opacity: 0.6 },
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
