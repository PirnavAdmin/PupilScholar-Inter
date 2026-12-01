import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import ParentDashboardScreen from '../features/parent/screens/ParentDashboardScreen';
import ParentChildrenScreen from '../features/parent/screens/ParentChildrenScreen';
import ParentAttendanceScreen from '../features/parent/screens/ParentAttendanceScreen';
import ParentResultsScreen from '../features/parent/screens/ParentResultsScreen';
import ParentExaminationsScreen from '../features/parent/screens/ParentExaminationsScreen';
import ParentFeesScreen from '../features/parent/screens/ParentFeesScreen';
import ParentTimetableScreen from '../features/parent/screens/ParentTimetableScreen';
import ParentCommunicationScreen from '../features/parent/screens/ParentCommunicationScreen';
import ParentAnnouncementsScreen from '../features/parent/screens/ParentAnnouncementsScreen';
import ParentDocumentsScreen from '../features/parent/screens/ParentDocumentsScreen';
import ParentProfileScreen from '../features/parent/screens/ParentProfileScreen';
import ParentSettingsScreen from '../features/parent/screens/ParentSettingsScreen';
import { useAuth } from '../context/AuthContext';
import { useParent } from '../features/parent/context/ParentContext';
import { colors, spacing, borderRadius } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

function ParentBottomTabs() {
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
          if (route.name === 'ParentHomeTab') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'ParentAttendanceTab') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'ParentFeesTab') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          } else if (route.name === 'ParentProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="ParentHomeTab"
        component={ParentDashboardScreen}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="ParentAttendanceTab"
        component={ParentAttendanceScreen}
        options={{ tabBarLabel: 'Attendance' }}
      />
      <Tab.Screen
        name="ParentFeesTab"
        component={ParentFeesScreen}
        options={{ tabBarLabel: 'Fees' }}
      />
      <Tab.Screen
        name="ParentProfileTab"
        component={ParentProfileScreen}
        options={{ tabBarLabel: 'My Profile' }}
      />
    </Tab.Navigator>
  );
}

const DRAWER_SECTIONS = [
  {
    header: 'MAIN',
    items: [
      { name: 'ParentDashboard', label: 'Dashboard', icon: 'grid-outline' },
    ],
  },
  {
    header: 'STUDENT & ACADEMICS',
    items: [
      { name: 'ParentChildrenDrawer', label: 'My Children', icon: 'people-outline' },
      { name: 'ParentAttendanceDrawer', label: 'Attendance', icon: 'calendar-outline' },
      { name: 'ParentResultsDrawer', label: 'Academics & Results', icon: 'ribbon-outline' },
      { name: 'ParentExamsDrawer', label: 'Examinations', icon: 'document-text-outline' },
      { name: 'ParentFeesDrawer', label: 'Fees & Payments', icon: 'wallet-outline' },
      { name: 'ParentTimetableDrawer', label: 'Timetable', icon: 'time-outline' },
      { name: 'ParentCommunicationDrawer', label: 'Communication', icon: 'chatbubbles-outline' },
      { name: 'ParentAnnouncementsDrawer', label: 'Announcements & Events', icon: 'megaphone-outline' },
      { name: 'ParentDocumentsDrawer', label: 'Documents', icon: 'folder-outline' },
    ],
  },
  {
    header: 'SETTINGS',
    items: [
      { name: 'ParentProfileDrawer', label: 'My Profile', icon: 'person-outline' },
      { name: 'ParentSettingsDrawer', label: 'Settings', icon: 'settings-outline' },
    ],
  },
];

function CustomParentDrawerContent(props) {
  const { state, navigation } = props;
  const { user, logout } = useAuth();
  const { activeChild } = useParent();
  const activeRouteName = state.routes[state.index]?.name;

  const displayName = user?.name || 'E2E Parent';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Parent Portal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View style={styles.drawerWrapper}>
      <View style={styles.drawerHeader}>
        <View style={styles.brandIcon}>
          <Ionicons name="school" size={22} color={colors.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.brandTitle}>PARENT PORTAL</Text>
          <Text style={styles.brandSub} numberOfLines={1}>
            Viewing: {activeChild ? `${activeChild.name} (${activeChild.department})` : 'All Children'}
          </Text>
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
              Parent • {user?.identifier || 'PAR-001'}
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

export default function ParentNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomParentDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Drawer.Screen
        name="ParentDashboard"
        component={ParentBottomTabs}
        options={{ title: 'Parent Dashboard' }}
      />
      <Drawer.Screen
        name="ParentChildrenDrawer"
        component={ParentChildrenScreen}
        options={{ title: 'My Children' }}
      />
      <Drawer.Screen
        name="ParentAttendanceDrawer"
        component={ParentAttendanceScreen}
        options={{ title: 'Attendance' }}
      />
      <Drawer.Screen
        name="ParentResultsDrawer"
        component={ParentResultsScreen}
        options={{ title: 'Academics & Results' }}
      />
      <Drawer.Screen
        name="ParentExamsDrawer"
        component={ParentExaminationsScreen}
        options={{ title: 'Examinations' }}
      />
      <Drawer.Screen
        name="ParentFeesDrawer"
        component={ParentFeesScreen}
        options={{ title: 'Fees & Payments' }}
      />
      <Drawer.Screen
        name="ParentTimetableDrawer"
        component={ParentTimetableScreen}
        options={{ title: 'Timetable' }}
      />
      <Drawer.Screen
        name="ParentCommunicationDrawer"
        component={ParentCommunicationScreen}
        options={{ title: 'Communication' }}
      />
      <Drawer.Screen
        name="ParentAnnouncementsDrawer"
        component={ParentAnnouncementsScreen}
        options={{ title: 'Announcements & Events' }}
      />
      <Drawer.Screen
        name="ParentDocumentsDrawer"
        component={ParentDocumentsScreen}
        options={{ title: 'Documents & Certificates' }}
      />
      <Drawer.Screen
        name="ParentProfileDrawer"
        component={ParentProfileScreen}
        options={{ title: 'My Profile' }}
      />
      <Drawer.Screen
        name="ParentSettingsDrawer"
        component={ParentSettingsScreen}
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
