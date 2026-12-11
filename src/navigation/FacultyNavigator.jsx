import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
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
import FacultyTimetableScreen from '../features/faculty/screens/FacultyTimetableScreen';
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
      { label: 'Dashboard', icon: 'home-outline', route: 'HomeTab', isTab: true, requiresUnlock: true, permissionKey: 'dashboard' },
      { label: 'Alerts & Notifications', icon: 'notifications-outline', route: 'FacultyNotifications', isTab: false, requiresUnlock: false, showBadge: true, permissionKey: 'notifications' },
    ],
  },
  {
    title: 'ACADEMICS',
    items: [
      { label: 'My Timetable', icon: 'time-outline', route: 'TimetableTab', isTab: true, requiresUnlock: true, permissionKey: 'timetable' },
      { label: 'My Classes', icon: 'book-outline', route: 'FacultyClasses', isTab: false, requiresUnlock: true, permissionKey: 'classes' },
      { label: 'Syllabus Management', icon: 'layers-outline', route: 'FacultySyllabus', isTab: false, requiresUnlock: true, permissionKey: 'classes' },
      { label: 'Student Attendance', icon: 'checkbox-outline', route: 'AttendanceTab', isTab: true, requiresUnlock: true, permissionKey: 'attendance' },
      { label: 'Marks Entry', icon: 'create-outline', route: 'MarksTab', isTab: true, requiresUnlock: true, permissionKey: 'marks' },
      { label: 'Exam & Invigilation Duties', icon: 'ribbon-outline', route: 'FacultyExamDuties', isTab: false, requiresUnlock: true, permissionKey: 'examduties' },
      { label: 'Question Papers', icon: 'document-text-outline', route: 'FacultyQuestionPapers', isTab: false, requiresUnlock: true, permissionKey: 'examduties' },
    ],
  },
  {
    title: 'HR & FINANCE',
    items: [
      { label: 'My Attendance & Punch', icon: 'finger-print-outline', route: 'FacultyMyAttendance', isTab: false, requiresUnlock: true, permissionKey: 'myattendance' },
      { label: 'Staff Leave Requests', icon: 'briefcase-outline', route: 'FacultyLeave', isTab: false, requiresUnlock: true, permissionKey: 'leave' },
      { label: 'Salary & Payslips', icon: 'wallet-outline', route: 'FacultyPayslips', isTab: false, requiresUnlock: true, permissionKey: 'payslips' },
      { label: 'Reimbursements & Claims', icon: 'receipt-outline', route: 'FacultyReimbursements', isTab: false, requiresUnlock: true, permissionKey: 'reimbursements' },
    ],
  },
  {
    title: 'CAMPUS SERVICES',
    items: [
      { label: 'Campus Canteen', icon: 'restaurant-outline', route: 'FacultyCanteen', isTab: false, requiresUnlock: false },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      { label: 'Holiday Calendar', icon: 'sunny-outline', route: 'FacultyHolidays', isTab: false, requiresUnlock: false, permissionKey: 'holidays' },
      { label: 'My Profile & Onboarding', icon: 'person-circle-outline', route: 'ProfileTab', isTab: true, requiresUnlock: false, permissionKey: 'profile' },
      { label: 'Settings & Security', icon: 'settings-outline', route: 'FacultySettings', isTab: false, requiresUnlock: false, permissionKey: 'settings' },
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
          else if (route.name === 'TimetableTab') iconName = focused ? 'time' : 'time-outline';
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
        name="TimetableTab"
        component={FacultyTimetableScreen}
        options={{ title: 'My Timetable', tabBarLabel: 'Timetable' }}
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
    photoUrl,
    selectedCampus,
    selectedBoard,
    selectedAcademicYear,
    unreadNotifications,
    canAccessModule,
    isPortalUnlocked,
  } = useFaculty();
  const { user, logout } = useAuth();
  const [contextOpen, setContextOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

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
              {photoUrl && !imgError ? (
                <Image
                  source={{ uri: photoUrl }}
                  style={{ width: 46, height: 46, borderRadius: 23 }}
                  onError={() => setImgError(true)}
                />
              ) : (
                <Text style={styles.drawerAvatarText}>{initials}</Text>
              )}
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
          {DRAWER_GROUPS.map((group) => {
            const visibleItems = group.items.filter(
              (item) => !item.permissionKey || canAccessModule(item.permissionKey)
            );
            if (visibleItems.length === 0) return null;
            return (
              <View key={group.title} style={styles.groupBlock}>
                <Text style={styles.groupTitle}>{group.title}</Text>
                {visibleItems.map((item) => {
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
            );
          })}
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
