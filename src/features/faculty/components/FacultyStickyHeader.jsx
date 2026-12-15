import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
  StatusBar,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFaculty } from '../context/FacultyContext';
import Cms3DIcon from './Cms3DIcon';
import FacultyNotificationBell from './FacultyNotificationBell';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

const TAB_ROUTES = new Set(['HomeTab', 'TimetableTab', 'AttendanceTab', 'MarksTab', 'ProfileTab']);

export const FACULTY_SEARCH_MODULES = [
  { id: 'dashboard', label: 'Dashboard', group: 'MAIN', route: 'HomeTab', isTab: true, requiresUnlock: true, permissionKey: 'dashboard', icon3d: 'dashboard', keywords: 'home overview summary live clock punch attendance' },
  { id: 'profile', label: 'My Profile', group: 'MAIN', route: 'ProfileTab', isTab: true, requiresUnlock: false, permissionKey: 'profile', icon3d: 'teaching-staff', keywords: 'profile details resume verification identity employee' },
  { id: 'profile-personal', label: 'Personal Information', group: 'MY PROFILE', route: 'ProfileTab', isTab: true, requiresUnlock: false, permissionKey: 'profile', stepIndex: 0, icon3d: 'teaching-staff', keywords: 'first name last name dob aadhaar pan mobile email gender photo' },
  { id: 'profile-bank', label: 'Bank Details', group: 'MY PROFILE', route: 'ProfileTab', isTab: true, requiresUnlock: false, permissionKey: 'profile', stepIndex: 1, icon3d: 'payroll', keywords: 'bank salary account ifsc branch uan pf' },
  { id: 'profile-address', label: 'Address Information', group: 'MY PROFILE', route: 'ProfileTab', isTab: true, requiresUnlock: false, permissionKey: 'profile', stepIndex: 2, icon3d: 'board', keywords: 'house street city pincode district state address' },
  { id: 'profile-experience', label: 'Experience Details', group: 'MY PROFILE', route: 'ProfileTab', isTab: true, requiresUnlock: false, permissionKey: 'profile', stepIndex: 3, icon3d: 'certificates', keywords: 'teaching experience history institution designation' },
  { id: 'profile-documents', label: 'Uploaded Documents', group: 'MY PROFILE', route: 'ProfileTab', isTab: true, requiresUnlock: false, permissionKey: 'profile', stepIndex: 4, icon3d: 'certificates', keywords: 'certificates pdf verification id proof attachments' },
  { id: 'profile-preview', label: 'Profile Preview & Submit', group: 'MY PROFILE', route: 'ProfileTab', isTab: true, requiresUnlock: false, permissionKey: 'profile', stepIndex: 5, icon3d: 'results', keywords: 'preview review submit verification summary' },
  { id: 'timetable', label: 'My Timetable', group: 'ACADEMICS', route: 'TimetableTab', isTab: true, requiresUnlock: true, permissionKey: 'timetable', icon3d: 'timetable', keywords: 'schedule classes periods lecture room monday saturday weekly' },
  { id: 'classes', label: 'My Classes', group: 'ACADEMICS', route: 'FacultyClasses', isTab: false, requiresUnlock: true, permissionKey: 'classes', icon3d: 'teaching-staff', keywords: 'classes sections workload teaching hours allocated subjects' },
  { id: 'syllabus', label: 'Syllabus Management', group: 'ACADEMICS', route: 'FacultySyllabus', isTab: false, requiresUnlock: true, permissionKey: 'classes', icon3d: 'subjects', keywords: 'syllabus chapters topics teaching plan progress' },
  { id: 'attendance', label: 'Student Attendance', group: 'ACADEMICS', route: 'AttendanceTab', isTab: true, requiresUnlock: true, permissionKey: 'attendance', icon3d: 'mark-attendance', keywords: 'roll call mark attendance students present absent daily register' },
  { id: 'monthly-report', label: 'Attendance Monthly Report', group: 'ACADEMICS', route: 'AttendanceTab', isTab: true, requiresUnlock: true, permissionKey: 'attendance', initialTab: 'monthly', icon3d: 'reports-analytics', keywords: 'monthly report attendance calendar percentage summary' },
  { id: 'defaulters', label: 'Attendance Defaulters', group: 'ACADEMICS', route: 'AttendanceTab', isTab: true, requiresUnlock: true, permissionKey: 'attendance', initialTab: 'defaulters', icon3d: 'reports-analytics', keywords: 'defaulters shortage threshold notice sms' },
  { id: 'marks', label: 'Marks Entry', group: 'ACADEMICS', route: 'MarksTab', isTab: true, requiresUnlock: true, permissionKey: 'marks', icon3d: 'marks-evaluation', keywords: 'marks evaluation exam score grades results' },
  { id: 'examduties', label: 'Exam Duties', group: 'ACADEMICS', route: 'FacultyExamDuties', isTab: false, requiresUnlock: true, permissionKey: 'examduties', icon3d: 'create-exam', keywords: 'invigilation hall superintendent exam duty' },
  { id: 'questionpapers', label: 'Question Papers', group: 'ACADEMICS', route: 'FacultyQuestionPapers', isTab: false, requiresUnlock: true, permissionKey: 'examduties', icon3d: 'create-exam', keywords: 'question papers previous year exam pdf download' },
  { id: 'myattendance', label: 'My Attendance', group: 'HR & FINANCE', route: 'FacultyMyAttendance', isTab: false, requiresUnlock: true, permissionKey: 'myattendance', icon3d: 'staff-attendance', keywords: 'biometric punch clock in check in out working hours regularization' },
  { id: 'leave', label: 'Staff Leave', group: 'HR & FINANCE', route: 'FacultyLeave', isTab: false, requiresUnlock: true, permissionKey: 'leave', icon3d: 'staff-leave', keywords: 'apply leave casual sick earned balance history' },
  { id: 'salary', label: 'Salary & Payslips', group: 'HR & FINANCE', route: 'FacultyPayslips', isTab: false, requiresUnlock: true, permissionKey: 'payslips', icon3d: 'payroll', keywords: 'payslip download salary gross net deductions' },
  { id: 'reimbursements', label: 'Reimbursements', group: 'HR & FINANCE', route: 'FacultyReimbursements', isTab: false, requiresUnlock: true, permissionKey: 'reimbursements', icon3d: 'reimbursement', keywords: 'reimbursements claim expenses bills travel' },
  { id: 'holidays', label: 'Holidays', group: 'HR & FINANCE', route: 'FacultyHolidays', isTab: false, requiresUnlock: false, permissionKey: 'holidays', icon3d: 'holiday-management', keywords: 'holidays calendar festivals public holiday' },
  { id: 'canteen', label: 'Canteen', group: 'CAMPUS SERVICES', route: 'FacultyCanteen', isTab: false, requiresUnlock: false, icon3d: 'fee-management', keywords: 'canteen food menu order lunch snacks' },
  { id: 'notifications', label: 'Notifications', group: 'COMMUNICATION', route: 'FacultyNotifications', isTab: false, requiresUnlock: false, icon3d: 'notifications', keywords: 'notifications alerts announcements unread history' },
  { id: 'settings', label: 'Settings', group: 'ADMINISTRATION', route: 'FacultySettings', isTab: false, requiresUnlock: false, permissionKey: 'settings', icon3d: 'general-settings', keywords: 'settings password preferences alerts context theme' },
];

export default function FacultyStickyHeader({
  navigation,
  route,
  options,
  back,
  showSearchBar = false,
}) {
  const insets = useSafeAreaInsets();
  const { canAccessModule, isPortalUnlocked } = useFaculty();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const topSafe = Math.max(
    insets.top,
    Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 20
  );

  const results = useMemo(() => {
    const allowed = FACULTY_SEARCH_MODULES.filter(
      (item) => !item.permissionKey || canAccessModule(item.permissionKey)
    );
    const q = query.trim().toLowerCase();
    if (!q) return allowed;
    return allowed.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [query, canAccessModule]);

  const handleSelect = (item) => {
    if (!isPortalUnlocked && item.requiresUnlock) {
      Alert.alert(
        'Module Locked',
        'Complete and submit your onboarding profile first to unlock daily teaching modules.'
      );
      return;
    }
    setSearchOpen(false);
    setQuery('');
    const params = {};
    if (typeof item.stepIndex === 'number') params.stepIndex = item.stepIndex;
    if (item.initialTab) params.initialTab = item.initialTab;
    const hasParams = Object.keys(params).length > 0;

    const currentRouteNames = navigation?.getState?.()?.routeNames || [];
    if (TAB_ROUTES.has(item.route)) {
      if (currentRouteNames.includes(item.route)) {
        navigation.navigate(item.route, hasParams ? params : undefined);
      } else {
        navigation.navigate('FacultyDrawer', {
          screen: 'FacultyTabs',
          params: { screen: item.route, ...(hasParams ? { params } : {}) },
        });
      }
    } else {
      navigation.navigate(item.route, hasParams ? params : undefined);
    }
  };

  const handleLeftPress = () => {
    if (back && navigation?.canGoBack?.()) {
      navigation.goBack();
      return;
    }
    const drawerParent = navigation?.getParent?.();
    if (drawerParent?.openDrawer) {
      drawerParent.openDrawer();
    } else if (navigation?.openDrawer) {
      navigation.openDrawer();
    } else if (navigation?.canGoBack?.()) {
      navigation.goBack();
    }
  };

  const titleText = options?.title || route?.name || 'Faculty Portal';
  const isNotifRoute = route?.name === 'FacultyNotifications';

  const isDashboardSearch = Boolean(showSearchBar) && !isNotifRoute;

  return (
    <View style={styles.headerOuter}>
      <View style={[styles.statusBand, { height: topSafe }]} />
      <View style={styles.topRow}>
        <TouchableOpacity
          onPress={handleLeftPress}
          style={styles.leftBtn}
          accessibilityLabel={back ? 'Go back' : 'Open menu'}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Ionicons
            name={back ? 'arrow-back' : 'menu'}
            size={20}
            color={colors.white}
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {titleText}
        </Text>

        <View style={styles.rightActions}>
          {!isDashboardSearch && !isNotifRoute ? (
            <TouchableOpacity
              onPress={() => setSearchOpen(true)}
              style={styles.actionPill}
              accessibilityLabel="Search modules"
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Cms3DIcon name="search" size={17} />
            </TouchableOpacity>
          ) : null}

          {!isNotifRoute ? <FacultyNotificationBell navigation={navigation} /> : null}
        </View>
      </View>

      {isDashboardSearch ? (
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.inlineSearchBar}
          onPress={() => setSearchOpen(true)}
        >
          <Cms3DIcon name="search" size={14} />
          <Text style={styles.inlineSearchPlaceholder} numberOfLines={1}>
            Search modules &amp; screens...
          </Text>
          <View style={styles.inlineCountPill}>
            <Text style={styles.inlineCountText}>{results.length}</Text>
          </View>
        </TouchableOpacity>
      ) : null}

      <Modal
        visible={searchOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSearchOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setSearchOpen(false)}>
          <View style={[styles.backdrop, { paddingTop: topSafe + 10 }]}>
            <TouchableWithoutFeedback>
              <View style={styles.searchCard}>
                <View style={styles.searchBar}>
                  <Cms3DIcon name="search" size={18} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search pages and modules..."
                    placeholderTextColor={colors.textMuted}
                    style={styles.searchInput}
                    autoFocus
                  />
                  {query ? (
                    <TouchableOpacity onPress={() => setQuery('')}>
                      <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={() => setSearchOpen(false)}>
                      <Ionicons name="close" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.countBar}>
                  <Text style={styles.countLabel}>
                    Showing {results.length} module{results.length === 1 ? '' : 's'} &amp; screens
                  </Text>
                </View>

                <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
                  {results.length === 0 ? (
                    <View style={styles.emptyBox}>
                      <Ionicons name="search-outline" size={26} color={colors.textMuted} />
                      <Text style={styles.emptyText}>No matching modules found</Text>
                    </View>
                  ) : (
                    results.map((item) => {
                      const locked = !isPortalUnlocked && item.requiresUnlock;
                      return (
                        <TouchableOpacity
                          key={item.id}
                          style={[styles.resultRow, locked && { opacity: 0.55 }]}
                          onPress={() => handleSelect(item)}
                        >
                          <View style={styles.resultIconBox}>
                            <Cms3DIcon name={item.icon3d} size={20} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.resultTitle}>{item.label}</Text>
                            <Text style={styles.resultGroup}>{item.group}</Text>
                          </View>
                          {locked ? (
                            <Ionicons name="lock-closed-outline" size={16} color={colors.textMuted} />
                          ) : (
                            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                          )}
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  headerOuter: {
    backgroundColor: colors.primary,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.16)',
    ...shadows.medium,
  },
  statusBand: {
    width: '100%',
    backgroundColor: '#172554',
  },
  topRow: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md - 2,
    gap: 10,
  },
  leftBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 16.5,
    fontWeight: '700',
    color: colors.white,
    letterSpacing: 0.15,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionPill: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginHorizontal: spacing.md - 2,
    marginTop: 2,
    marginBottom: 8,
    height: 32,
    paddingHorizontal: 10,
    borderRadius: borderRadius.sm + 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  inlineSearchPlaceholder: {
    flex: 1,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
  },
  inlineCountPill: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: borderRadius.full,
  },
  inlineCountText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.white,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.42)',
    paddingHorizontal: spacing.md,
  },
  searchCard: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.large,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: colors.text,
    paddingVertical: 4,
  },
  countBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  countLabel: {
    ...typography.caption,
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: 6,
  },
  emptyText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  resultIconBox: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultTitle: {
    ...typography.body,
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  resultGroup: {
    ...typography.caption,
    fontSize: 10.5,
    color: colors.textMuted,
    marginTop: 1,
  },
});
