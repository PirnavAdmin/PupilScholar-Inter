import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  ScrollView,
  Platform,
  StatusBar,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFaculty } from '../features/faculty/context/FacultyContext';
import { useAuth } from '../context/AuthContext';
import AcademicContextModal from '../features/faculty/components/AcademicContextModal';
import FacultyStickyHeader from '../features/faculty/components/FacultyStickyHeader';
import Cms3DIcon from '../features/faculty/components/Cms3DIcon';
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
      { label: 'Dashboard', icon: 'home-outline', icon3d: 'dashboard', route: 'HomeTab', isTab: true, requiresUnlock: true, permissionKey: 'dashboard' },
      { label: 'My Profile', icon: 'person-circle-outline', icon3d: 'teaching-staff', route: 'ProfileTab', isTab: true, requiresUnlock: false, permissionKey: 'profile' },
    ],
  },
  {
    title: 'ACADEMICS',
    items: [
      { label: 'My Timetable', icon: 'time-outline', icon3d: 'timetable', route: 'TimetableTab', isTab: true, requiresUnlock: true, permissionKey: 'timetable' },
      { label: 'My Classes', icon: 'book-outline', icon3d: 'teaching-staff', route: 'FacultyClasses', isTab: false, requiresUnlock: true, permissionKey: 'classes' },
      { label: 'Syllabus Management', icon: 'layers-outline', icon3d: 'subjects', route: 'FacultySyllabus', isTab: false, requiresUnlock: true, permissionKey: 'classes' },
      { label: 'Student Attendance', icon: 'checkbox-outline', icon3d: 'mark-attendance', route: 'AttendanceTab', isTab: true, requiresUnlock: true, permissionKey: 'attendance' },
      { label: 'Marks Entry', icon: 'create-outline', icon3d: 'marks-evaluation', route: 'MarksTab', isTab: true, requiresUnlock: true, permissionKey: 'marks' },
      { label: 'Exam Duties', icon: 'ribbon-outline', icon3d: 'create-exam', route: 'FacultyExamDuties', isTab: false, requiresUnlock: true, permissionKey: 'examduties' },
      { label: 'Question Papers', icon: 'document-text-outline', icon3d: 'create-exam', route: 'FacultyQuestionPapers', isTab: false, requiresUnlock: true, permissionKey: 'examduties' },
    ],
  },
  {
    title: 'HR & FINANCE',
    items: [
      { label: 'My Attendance', icon: 'finger-print-outline', icon3d: 'staff-attendance', route: 'FacultyMyAttendance', isTab: false, requiresUnlock: true, permissionKey: 'myattendance' },
      { label: 'Staff Leave', icon: 'briefcase-outline', icon3d: 'staff-leave', route: 'FacultyLeave', isTab: false, requiresUnlock: true, permissionKey: 'leave' },
      { label: 'Salary & Payslips', icon: 'wallet-outline', icon3d: 'payroll', route: 'FacultyPayslips', isTab: false, requiresUnlock: true, permissionKey: 'payslips' },
      { label: 'Reimbursements', icon: 'receipt-outline', icon3d: 'reimbursement', route: 'FacultyReimbursements', isTab: false, requiresUnlock: true, permissionKey: 'reimbursements' },
      { label: 'Holidays', icon: 'sunny-outline', icon3d: 'holiday-management', route: 'FacultyHolidays', isTab: false, requiresUnlock: false, permissionKey: 'holidays' },
    ],
  },
  {
    title: 'CAMPUS SERVICES',
    items: [
      { label: 'Canteen', icon: 'restaurant-outline', icon3d: 'fee-management', route: 'FacultyCanteen', isTab: false, requiresUnlock: false },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [
      { label: 'Settings', icon: 'settings-outline', icon3d: 'general-settings', route: 'FacultySettings', isTab: false, requiresUnlock: false, permissionKey: 'settings' },
    ],
  },
];

function FacultyBottomTabs({ onLogout }) {
  const { isPortalUnlocked } = useFaculty();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 10);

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
      backBehavior="history"
      initialRouteName={isPortalUnlocked ? 'HomeTab' : 'ProfileTab'}
      screenOptions={({ route }) => ({
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          height: 58 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 8,
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        header: (props) => (
          <FacultyStickyHeader
            {...props}
            showSearchBar={props.route?.name === 'HomeTab'}
          />
        ),
        tabBarIcon: ({ focused }) => {
          let icon3d = 'dashboard';
          if (route.name === 'HomeTab') icon3d = 'dashboard';
          else if (route.name === 'TimetableTab') icon3d = 'timetable';
          else if (route.name === 'AttendanceTab') icon3d = 'mark-attendance';
          else if (route.name === 'MarksTab') icon3d = 'marks-evaluation';
          else if (route.name === 'ProfileTab') icon3d = 'teaching-staff';
          return (
            <View style={{ opacity: focused ? 1 : 0.68, transform: [{ scale: focused ? 1.06 : 0.96 }] }}>
              <Cms3DIcon name={icon3d} size={23} />
            </View>
          );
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
        options={{ title: 'My Profile', tabBarLabel: 'Profile' }}
      >
        {(props) => <FacultyProfileScreen {...props} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

const ONBOARDING_STEPS = [
  { stepIndex: 0, label: '1. Personal Info' },
  { stepIndex: 1, label: '2. Bank Details' },
  { stepIndex: 2, label: '3. Address Info' },
  { stepIndex: 3, label: '4. Experience' },
  { stepIndex: 4, label: '5. Documents' },
  { stepIndex: 5, label: '6. Review & Submit' },
];

function FacultyDrawerContent({ navigation, state, onLogout }) {
  const insets = useSafeAreaInsets();
  const {
    profile,
    photoUrl,
    selectedCampus,
    selectedBoard,
    selectedAcademicYear,
    canAccessModule,
    isPortalUnlocked,
  } = useFaculty();
  const { user, logout } = useAuth();
  const [contextOpen, setContextOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  const tabState = state?.routes?.[0]?.state;
  const activeRoute = tabState
    ? tabState.routes?.[tabState.index || 0]?.name
    : isPortalUnlocked
    ? 'HomeTab'
    : 'ProfileTab';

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

  const topSafe = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight || 28 : 20
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.card }}>
      {/* Dedicated Status-Bar Spacer so Profile Card never mixes with top system bar */}
      <View style={{ height: topSafe, backgroundColor: '#172554' }} />

      {/* Fixed Header Profile Card */}
      <View style={styles.drawerHeader}>
        <View style={styles.drawerProfileCard}>
          <View style={styles.drawerHeaderTop}>
            <View style={styles.drawerAvatar}>
              {photoUrl && !imgError ? (
                <Image
                  source={{ uri: photoUrl }}
                  style={{ width: 48, height: 48, borderRadius: 24 }}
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
              <View style={styles.drawerEmpBadge}>
                <Text style={styles.drawerEmpId}>
                  ID: {profile?.employeeId || user?.identifier || '--'}
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={styles.contextPill}
            activeOpacity={0.8}
            onPress={() => setContextOpen(true)}
          >
            <Cms3DIcon name="academic-year" size={16} />
            <Text style={styles.contextPillText} numberOfLines={1}>
              {selectedCampus?.campusCode || selectedCampus?.code || selectedCampus?.name || 'Main'} •{' '}
              {selectedBoard?.boardCode || selectedBoard?.code || selectedBoard?.boardName || 'Board'} •{' '}
              {selectedAcademicYear?.academicYearName || selectedAcademicYear?.yearName || selectedAcademicYear?.name || 'Year'}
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
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: spacing.xs, paddingBottom: spacing.md }}
        showsVerticalScrollIndicator={false}
      >

        {/* Onboarding Quick Steps (when profile verification pending, matching FacultySidebar.jsx) */}
        {!isPortalUnlocked ? (
          <View style={styles.onboardingBox}>
            <Text style={styles.onboardingTitle}>PROFILE ONBOARDING</Text>
            {ONBOARDING_STEPS.map((s) => (
              <TouchableOpacity
                key={s.stepIndex}
                style={styles.onboardingRow}
                onPress={() => {
                  navigation.closeDrawer();
                  navigation.navigate('FacultyTabs', {
                    screen: 'ProfileTab',
                    params: { stepIndex: s.stepIndex },
                  });
                }}
              >
                <Ionicons name="checkmark-circle-outline" size={15} color={colors.primary} />
                <Text style={styles.onboardingStepText}>{s.label}</Text>
                <Ionicons name="chevron-forward" size={13} color={colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {/* Grouped Menu Sections */}
        <View style={styles.menuBody}>
          {DRAWER_GROUPS.map((group, gIdx) => {
            const visibleItems = group.items.filter(
              (item) => !item.permissionKey || canAccessModule(item.permissionKey)
            );
            if (visibleItems.length === 0) return null;
            return (
              <View key={group.title} style={[styles.groupBlock, gIdx > 0 && styles.groupDivider]}>
                <Text style={styles.groupTitle}>{group.title}</Text>
                {visibleItems.map((item) => {
                  const locked = !isPortalUnlocked && item.requiresUnlock;
                  const active = activeRoute === item.route && !locked;
                  return (
                    <TouchableOpacity
                      key={item.route}
                      activeOpacity={0.75}
                      style={[
                        styles.menuRow,
                        active && styles.menuRowActive,
                        locked && styles.menuRowLocked,
                      ]}
                      onPress={() => handlePressItem(item)}
                    >
                      {active ? <View style={styles.activeBar} /> : null}
                      <View style={[styles.menuIconWrap, active && styles.menuIconWrapActive]}>
                        {locked ? (
                          <Ionicons
                            name="lock-closed-outline"
                            size={18}
                            color={colors.textMuted}
                          />
                        ) : (
                          <Cms3DIcon name={item.icon3d || 'dashboard'} size={20} />
                        )}
                      </View>
                      <Text
                        style={[
                          styles.menuLabel,
                          active && styles.menuLabelActive,
                          locked && { color: colors.textMuted },
                        ]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                      {locked ? (
                        <Ionicons name="lock-closed" size={13} color={colors.textMuted} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Sign Out Footer */}
      <View style={[styles.drawerFooter, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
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
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        drawerStyle: {
          width: '84%',
          maxWidth: 324,
          backgroundColor: colors.card,
        },
        overlayColor: 'rgba(15, 23, 42, 0.45)',
      }}
      drawerContent={(props) => <FacultyDrawerContent {...props} onLogout={onLogout} />}
    >
      <Drawer.Screen name="FacultyTabs">
        {() => <FacultyBottomTabs onLogout={onLogout} />}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  drawerHeader: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm + 4,
    paddingTop: spacing.sm + 2,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.16)',
  },
  drawerProfileCard: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    padding: spacing.sm + 4,
  },
  drawerHeaderTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2 },
  drawerAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  drawerAvatarText: { color: colors.white, fontWeight: '800', fontSize: 18 },
  drawerName: { ...typography.subtitle, color: colors.white, fontSize: 15.5, fontWeight: '700' },
  drawerRole: { ...typography.caption, color: '#DBEAFE', fontSize: 12, marginTop: 1 },
  drawerEmpBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  drawerEmpId: { color: colors.white, fontSize: 10.5, fontWeight: '700' },
  contextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.md,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
  },
  contextPillText: { flex: 1, color: colors.white, fontSize: 12, fontWeight: '600' },
  lockNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs + 2,
    backgroundColor: 'rgba(217,119,6,0.28)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
  },
  lockNoticeText: { color: colors.warningLight, fontSize: 11, fontWeight: '600' },
  onboardingBox: {
    marginHorizontal: spacing.sm + 2,
    marginTop: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  onboardingTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  onboardingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  onboardingStepText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.text,
  },
  menuBody: { paddingVertical: spacing.md - 2, paddingHorizontal: spacing.sm + 2 },
  groupBlock: { marginBottom: spacing.sm + 4 },
  groupDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm + 4,
  },
  groupTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.9,
    paddingHorizontal: spacing.sm,
    marginBottom: 6,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    marginBottom: 3,
    position: 'relative',
  },
  menuRowActive: {
    backgroundColor: '#EFF6FF',
  },
  menuRowLocked: { opacity: 0.58 },
  activeBar: {
    position: 'absolute',
    left: 0,
    top: 6,
    bottom: 6,
    width: 3.5,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  menuIconWrap: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIconWrapActive: {
    backgroundColor: '#DBEAFE',
    borderColor: '#BFDBFE',
  },
  menuLabel: { ...typography.body, fontSize: 13.5, fontWeight: '600', color: colors.text, flex: 1 },
  menuLabelActive: { color: colors.primary, fontWeight: '700' },
  drawerFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm + 2,
    backgroundColor: colors.surface,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  logoutText: { ...typography.body, fontWeight: '700', color: colors.danger },
});
