import React from 'react';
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
import { useAuth } from '../context/AuthContext';
import { useSuperAdmin } from '../features/superAdmin/context/SuperAdminContext';
import SaDashboardScreen from '../features/superAdmin/screens/SaDashboardScreen';
import { SaCollegesScreen } from '../features/superAdmin/screens/SaCollegesScreen';
import { SaAdminsScreen } from '../features/superAdmin/screens/SaAdminsScreen';
import SaSubscriptionsScreen from '../features/superAdmin/screens/SaSubscriptionsScreen';
import { SaProfileScreen } from '../features/superAdmin/screens/SaPlatformScreens';
import { colors, spacing, typography, borderRadius } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

const DRAWER_GROUPS = [
  {
    title: 'OVERVIEW',
    items: [
      { label: 'Dashboard', icon: 'home-outline', route: 'HomeTab', isTab: true },
    ],
  },
  {
    title: 'COLLEGE MANAGEMENT',
    items: [
      { label: 'College Management', icon: 'business-outline', route: 'CollegesTab', isTab: true },
      { label: 'Register College', icon: 'add-circle-outline', route: 'SaRegisterCollege', isTab: false },
      { label: 'College Admins', icon: 'people-outline', route: 'AdminsTab', isTab: true },
      { label: 'Add College Admin', icon: 'person-add-outline', route: 'SaAddCollegeAdmin', isTab: false },
    ],
  },
  {
    title: 'LEADS & ENQUIRIES',
    items: [
      { label: 'Enquiry Management', icon: 'mail-unread-outline', route: 'SaEnquiries', isTab: false },
    ],
  },
  {
    title: 'PLATFORM & SAAS',
    items: [
      { label: 'Module Management', icon: 'grid-outline', route: 'SaModules', isTab: false },
      { label: 'Landing Page Config', icon: 'color-palette-outline', route: 'SaLandingConfig', isTab: false },
    ],
  },
  {
    title: 'SUBSCRIPTIONS & BILLING',
    items: [
      { label: 'Subscriptions & Plans', icon: 'layers-outline', route: 'SubscriptionsTab', isTab: true },
      { label: 'Payments & Invoices', icon: 'card-outline', route: 'SaPayments', isTab: false, showBadge: true },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { label: 'Audit Logs', icon: 'list-outline', route: 'SaAuditLogs', isTab: false },
      { label: 'Global Settings', icon: 'settings-outline', route: 'SaSettings', isTab: false },
      { label: 'My Profile', icon: 'person-circle-outline', route: 'ProfileTab', isTab: true },
    ],
  },
];

function SuperAdminTabNavigator({ navigation, onLogout }) {
  const { pendingPaymentsCount } = useSuperAdmin();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.primary, elevation: 0, shadowOpacity: 0 },
        headerShadowVisible: false,
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 17 },
        headerLeft: () => (
          <TouchableOpacity
            style={styles.headerMenuBtn}
            onPress={() => navigation.openDrawer()}
          >
            <Ionicons name="menu" size={24} color={colors.white} />
          </TouchableOpacity>
        ),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: styles.tabBarStyle,
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarIcon: ({ focused, color }) => {
          let iconName = 'home-outline';
          if (route.name === 'HomeTab') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'CollegesTab') iconName = focused ? 'business' : 'business-outline';
          else if (route.name === 'AdminsTab') iconName = focused ? 'people' : 'people-outline';
          else if (route.name === 'SubscriptionsTab') iconName = focused ? 'layers' : 'layers-outline';
          else if (route.name === 'ProfileTab') iconName = focused ? 'person-circle' : 'person-circle-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={SaDashboardScreen}
        options={{ title: 'Super Admin', tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="CollegesTab"
        component={SaCollegesScreen}
        options={{ title: 'Colleges', tabBarLabel: 'Colleges' }}
      />
      <Tab.Screen
        name="AdminsTab"
        component={SaAdminsScreen}
        options={{ title: 'Admins & Users', tabBarLabel: 'Admins' }}
      />
      <Tab.Screen
        name="SubscriptionsTab"
        component={SaSubscriptionsScreen}
        options={{
          title: 'SaaS Billing',
          tabBarLabel: 'Billing',
          tabBarBadge: pendingPaymentsCount > 0 ? pendingPaymentsCount : undefined,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        options={{ title: 'My Profile', tabBarLabel: 'Profile' }}
      >
        {(props) => <SaProfileScreen {...props} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function SuperAdminDrawerContent({ navigation, onLogout }) {
  const { user, logout } = useAuth();
  const { settings, colleges, pendingPaymentsCount } = useSuperAdmin();

  const displayName = user?.name || user?.fullName || 'Super Admin';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'SA';

  const handlePress = (item) => {
    navigation.closeDrawer();
    if (item.isTab) {
      navigation.navigate('SuperAdminTabs', { screen: item.route });
    } else {
      navigation.navigate(item.route);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'End your Super Administrator session?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => (typeof onLogout === 'function' ? onLogout() : logout()),
      },
    ]);
  };

  return (
    <View style={styles.drawerRoot}>
      <DrawerContentScrollView contentContainerStyle={styles.drawerScroll}>
        <View style={styles.drawerHeader}>
          <View style={styles.drawerHeaderTop}>
            <View style={styles.drawerAvatar}>
              <Text style={styles.drawerAvatarText}>{initials}</Text>
            </View>
            <View style={styles.drawerHeaderInfo}>
              <Text style={styles.drawerName} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.drawerRole} numberOfLines={1}>
                Super Administrator • {colleges.length} Colleges
              </Text>
              <Text style={styles.drawerEmpId}>
                {settings?.platformName || 'PIRNAV CMS'} • {user?.email || '--'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.menuBody}>
          {DRAWER_GROUPS.map((group) => (
            <View key={group.title} style={styles.groupBlock}>
              <Text style={styles.groupTitle}>{group.title}</Text>
              {group.items.map((item) => (
                <TouchableOpacity
                  key={item.route}
                  style={styles.menuRow}
                  onPress={() => handlePress(item)}
                >
                  <Ionicons name={item.icon} size={20} color={colors.primary} />
                  <Text style={styles.menuLabel} numberOfLines={1}>
                    {item.label}
                  </Text>
                  {item.showBadge && pendingPaymentsCount > 0 ? (
                    <View style={styles.drawerBadge}>
                      <Text style={styles.drawerBadgeText}>{pendingPaymentsCount}</Text>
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
    </View>
  );
}

export default function SuperAdminNavigator({ onLogout }) {
  return (
    <Drawer.Navigator
      drawerContent={(props) => (
        <SuperAdminDrawerContent {...props} onLogout={onLogout} />
      )}
      screenOptions={{ headerShown: false, drawerType: 'front' }}
    >
      <Drawer.Screen name="SuperAdminTabs">
        {(props) => <SuperAdminTabNavigator {...props} onLogout={onLogout} />}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  headerMenuBtn: { marginLeft: 14, padding: 4 },
  tabBarStyle: {
    height: 64,
    paddingBottom: 9,
    paddingTop: 7,
    backgroundColor: colors.card,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    elevation: 4,
  },
  tabBarLabel: { fontSize: 11, fontWeight: '600' },
  drawerRoot: { flex: 1, backgroundColor: colors.card },
  drawerScroll: { paddingTop: 0 },
  drawerHeader: {
    backgroundColor: colors.primary,
    paddingTop: 48,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
  },
  drawerHeaderTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  drawerHeaderInfo: { flex: 1 },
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
  drawerAvatarText: { color: colors.white, fontWeight: '800', fontSize: 17 },
  drawerName: { ...typography.subtitle, color: colors.white, fontSize: 16 },
  drawerRole: { ...typography.caption, color: colors.primaryLight, marginTop: 2 },
  drawerEmpId: { ...typography.caption, color: 'rgba(255,255,255,0.75)', fontSize: 11, marginTop: 3 },
  menuBody: { paddingVertical: spacing.md, paddingHorizontal: spacing.sm },
  groupBlock: { marginBottom: spacing.md },
  groupTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.8,
    paddingHorizontal: spacing.sm,
    marginBottom: 6,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 11,
    paddingHorizontal: spacing.sm,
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
    paddingHorizontal: 8,
  },
  logoutText: { ...typography.body, fontWeight: '700', color: colors.danger },
});
