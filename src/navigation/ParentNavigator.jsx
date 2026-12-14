import React, { useMemo, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useParent } from '../features/parent/context/ParentContext';
import ParentSheetModal from '../features/parent/components/ParentSheetModal';

import ParentHomeScreen from '../features/parent/screens/ParentHomeScreen';
import ParentAttendanceScreen from '../features/parent/screens/ParentAttendanceScreen';
import ParentAcademicsScreen from '../features/parent/screens/ParentAcademicsScreen';
import ParentFeesScreen from '../features/parent/screens/ParentFeesScreen';
import ParentProfileScreen from '../features/parent/screens/ParentProfileScreen';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

const DRAWER_GROUPS = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', icon: 'home-outline', route: 'HomeTab', isTab: true },
      { label: 'My Children', icon: 'people-outline', route: 'ParentChildren', isTab: false },
      { label: 'Notifications', icon: 'notifications-outline', route: 'ParentNotifications', isTab: false, showBadge: true },
    ],
  },
  {
    title: 'ACADEMICS',
    items: [
      { label: 'Attendance', icon: 'checkmark-circle-outline', route: 'AttendanceTab', isTab: true },
      { label: 'Academics & Results', icon: 'school-outline', route: 'AcademicsTab', isTab: true },
      { label: 'Child Syllabus', icon: 'book-outline', route: 'ParentSyllabus', isTab: false },
      { label: 'Examinations & Hall Ticket', icon: 'document-text-outline', route: 'ParentExaminations', isTab: false },
      { label: 'Class Timetable', icon: 'calendar-outline', route: 'ParentTimetable', isTab: false },
    ],
  },
  {
    title: 'FINANCE & RECORDS',
    items: [
      { label: 'Fee Ledger & Receipts', icon: 'wallet-outline', route: 'FeesTab', isTab: true },
      { label: 'Pay Fee Online', icon: 'card-outline', route: 'ParentPayFee', isTab: false },
      { label: 'Documents & Certificates', icon: 'folder-open-outline', route: 'ParentDocuments', isTab: false },
    ],
  },
  {
    title: 'CAMPUS & ACCOUNT',
    items: [
      { label: 'Announcements & Events', icon: 'megaphone-outline', route: 'ParentAnnouncements', isTab: false },
      { label: 'Teacher Communication', icon: 'chatbubbles-outline', route: 'ParentCommunication', isTab: false },
      { label: 'Guardian Profile', icon: 'person-circle-outline', route: 'ProfileTab', isTab: true },
      { label: 'Settings & Security', icon: 'settings-outline', route: 'ParentSettings', isTab: false },
    ],
  },
];

function ParentBottomTabs({ onLogout }) {
  const { unreadNotifications } = useParent();

  return (
    <Tab.Navigator
      initialRouteName="HomeTab"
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
            onPress={() => navigation.navigate('ParentNotifications')}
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
          else if (route.name === 'AttendanceTab') iconName = focused ? 'checkmark-circle' : 'checkmark-circle-outline';
          else if (route.name === 'AcademicsTab') iconName = focused ? 'school' : 'school-outline';
          else if (route.name === 'FeesTab') iconName = focused ? 'wallet' : 'wallet-outline';
          else if (route.name === 'ProfileTab') iconName = focused ? 'person-circle' : 'person-circle-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={ParentHomeScreen}
        options={{ title: 'Parent Dashboard', tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="AttendanceTab"
        component={ParentAttendanceScreen}
        options={{ title: 'Attendance', tabBarLabel: 'Attendance' }}
      />
      <Tab.Screen
        name="AcademicsTab"
        component={ParentAcademicsScreen}
        options={{ title: 'Academics & Marks', tabBarLabel: 'Academics' }}
      />
      <Tab.Screen
        name="FeesTab"
        component={ParentFeesScreen}
        options={{ title: 'Fees & Receipts', tabBarLabel: 'Fees' }}
      />
      <Tab.Screen
        name="ProfileTab"
        options={{ title: 'Guardian Profile', tabBarLabel: 'Profile' }}
      >
        {(props) => <ParentProfileScreen {...props} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function ParentDrawerContent({ navigation, onLogout }) {
  const {
    parentUser,
    availableChildren,
    activeChildId,
    setActiveChildId,
    child,
    academicYears,
    selectedYear,
    setSelectedYear,
    unreadNotifications,
  } = useParent();
  const { logout } = useAuth();

  const [childSheetOpen, setChildSheetOpen] = useState(false);
  const [yearSheetOpen, setYearSheetOpen] = useState(false);

  const displayName = parentUser?.name || 'Parent / Guardian';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'PG';

  const childOptions = useMemo(
    () =>
      availableChildren.map((c) => ({
        label: c.name,
        subtitle: [c.roll ? `Roll ${c.roll}` : null, c.programme || c.group].filter(Boolean).join(' · '),
        value: c.id,
      })),
    [availableChildren]
  );

  const yearOptions = useMemo(
    () =>
      (Array.isArray(academicYears) ? academicYears : []).map((y) => ({
        label: typeof y === 'string' ? y : (y.name || y.year || y.academicYear || 'Current Year'),
        value: typeof y === 'string' ? y : (y.id || y.academicYearId || y.name),
      })),
    [academicYears]
  );

  const activeYearLabel =
    yearOptions.find((y) => y.value === selectedYear)?.label ||
    (typeof selectedYear === 'object' ? selectedYear?.name : selectedYear) ||
    'Academic Year';

  const handlePressItem = (item) => {
    navigation.closeDrawer();
    if (item.isTab) {
      navigation.navigate('ParentTabs', { screen: item.route });
    } else {
      navigation.navigate(item.route);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'End your Parent Portal session?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          if (typeof onLogout === 'function') onLogout();
          else logout?.();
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
              <Text style={styles.drawerRole} numberOfLines={1}>
                {parentUser?.relation || 'Guardian'} · Verified Parent
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.contextPill} onPress={() => setChildSheetOpen(true)}>
            <Ionicons name="person-outline" size={14} color={colors.white} />
            <Text style={styles.contextPillText} numberOfLines={1}>
              {child ? `${child.name}${child.roll ? ` (${child.roll})` : ''}` : 'Select Child'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.white} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.contextPill, { marginTop: 6 }]} onPress={() => setYearSheetOpen(true)}>
            <Ionicons name="calendar-outline" size={14} color={colors.white} />
            <Text style={styles.contextPillText} numberOfLines={1}>
              {activeYearLabel}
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

      <TouchableOpacity style={styles.signOutFooter} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>

      <ParentSheetModal
        visible={childSheetOpen}
        title="Switch Active Child"
        options={childOptions}
        selectedValue={activeChildId}
        onSelect={(v) => setActiveChildId(v)}
        onClose={() => setChildSheetOpen(false)}
      />

      <ParentSheetModal
        visible={yearSheetOpen}
        title="Select Academic Year"
        options={yearOptions}
        selectedValue={selectedYear}
        onSelect={(v) => setSelectedYear(v)}
        onClose={() => setYearSheetOpen(false)}
      />
    </View>
  );
}

export default function ParentNavigator({ onLogout }) {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <ParentDrawerContent {...props} onLogout={onLogout} />}
      screenOptions={{ headerShown: false, drawerType: 'front' }}
    >
      <Drawer.Screen name="ParentTabs">
        {(props) => <ParentBottomTabs {...props} onLogout={onLogout} />}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  bellBadge: {
    position: 'absolute',
    right: -2,
    top: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: { fontSize: 10, fontWeight: '700', color: colors.white },
  drawerHeader: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl + 10,
    paddingBottom: spacing.md,
  },
  drawerHeaderTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2, marginBottom: spacing.md },
  drawerAvatar: {
    width: 46,
    height: 46,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerAvatarText: { fontSize: 17, fontWeight: '800', color: colors.white },
  drawerName: { fontSize: 16, fontWeight: '700', color: colors.white },
  drawerRole: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  contextPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 7,
  },
  contextPillText: { flex: 1, fontSize: 12, fontWeight: '600', color: colors.white },
  menuBody: { paddingVertical: spacing.sm },
  groupBlock: { marginBottom: spacing.sm },
  groupTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    letterSpacing: 0.6,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
  },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  drawerBadge: {
    backgroundColor: colors.danger,
    borderRadius: borderRadius.full,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  drawerBadgeText: { fontSize: 11, fontWeight: '700', color: colors.white },
  signOutFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  signOutText: { ...typography.subtitle, fontSize: 14, color: colors.danger },
});
