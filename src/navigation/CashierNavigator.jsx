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
import { useCashier } from '../features/canteenCashier/context/CashierContext';
import CashierDashboardScreen from '../features/canteenCashier/screens/CashierDashboardScreen';
import CashierOrdersScreen from '../features/canteenCashier/screens/CashierOrdersScreen';
import CashierWalletsScreen from '../features/canteenCashier/screens/CashierWalletsScreen';
import CashierReportsScreen from '../features/canteenCashier/screens/CashierReportsScreen';
import { CashierProfileScreen } from '../features/canteenCashier/screens/CashierHrScreens';
import { colors, spacing, typography, borderRadius } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

const DRAWER_GROUPS = [
  {
    title: 'CANTEEN POS',
    items: [
      { label: 'POS Dashboard', icon: 'home-outline', route: 'HomeTab', isTab: true },
      { label: 'Counter POS & Orders', icon: 'receipt-outline', route: 'OrdersTab', isTab: true, showBadge: true },
      { label: 'Campus Wallets', icon: 'wallet-outline', route: 'WalletsTab', isTab: true },
      { label: 'Cashier Reports', icon: 'bar-chart-outline', route: 'ReportsTab', isTab: true },
    ],
  },
  {
    title: 'HR & SELF SERVICE',
    items: [
      { label: 'My Attendance', icon: 'finger-print-outline', route: 'CashierAttendance', isTab: false },
      { label: 'Staff Leave', icon: 'calendar-outline', route: 'CashierLeave', isTab: false },
      { label: 'Reimbursements', icon: 'cash-outline', route: 'CashierReimbursements', isTab: false },
      { label: 'Holidays', icon: 'sunny-outline', route: 'CashierHolidays', isTab: false },
      { label: 'My Profile & Settings', icon: 'person-circle-outline', route: 'ProfileTab', isTab: true },
    ],
  },
];

function CashierTabNavigator({ navigation, onLogout }) {
  const { pendingOrdersCount } = useCashier();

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
          else if (route.name === 'OrdersTab') iconName = focused ? 'receipt' : 'receipt-outline';
          else if (route.name === 'WalletsTab') iconName = focused ? 'wallet' : 'wallet-outline';
          else if (route.name === 'ReportsTab') iconName = focused ? 'bar-chart' : 'bar-chart-outline';
          else if (route.name === 'ProfileTab') iconName = focused ? 'person-circle' : 'person-circle-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={CashierDashboardScreen}
        options={{ title: 'Cashier POS', tabBarLabel: 'Overview' }}
      />
      <Tab.Screen
        name="OrdersTab"
        component={CashierOrdersScreen}
        options={{
          title: 'Counter POS & Orders',
          tabBarLabel: 'Orders',
          tabBarBadge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
        }}
      />
      <Tab.Screen
        name="WalletsTab"
        component={CashierWalletsScreen}
        options={{ title: 'Campus Wallets', tabBarLabel: 'Wallets' }}
      />
      <Tab.Screen
        name="ReportsTab"
        component={CashierReportsScreen}
        options={{ title: 'Cashier Reports', tabBarLabel: 'Reports' }}
      />
      <Tab.Screen
        name="ProfileTab"
        options={{ title: 'Profile & Settings', tabBarLabel: 'Profile' }}
      >
        {(props) => <CashierProfileScreen {...props} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function CashierDrawerContent({ navigation, onLogout }) {
  const { user, logout } = useAuth();
  const { assignedOutlet, pendingOrdersCount } = useCashier();

  const displayName = user?.name || user?.fullName || 'Canteen Cashier';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'CC';

  const handlePress = (item) => {
    navigation.closeDrawer();
    if (item.isTab) {
      navigation.navigate('CashierTabs', { screen: item.route });
    } else {
      navigation.navigate(item.route);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'End your Canteen Cashier POS session?', [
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
                Cashier • {assignedOutlet?.name || 'Counter POS'}
              </Text>
              <Text style={styles.drawerEmpId}>
                ID: {user?.identifier || user?.staffId || '--'} •{' '}
                {assignedOutlet?.code || 'OUT-LOCKED'}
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
                  {item.showBadge && pendingOrdersCount > 0 ? (
                    <View style={styles.drawerBadge}>
                      <Text style={styles.drawerBadgeText}>{pendingOrdersCount}</Text>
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

export default function CashierNavigator({ onLogout }) {
  return (
    <Drawer.Navigator
      drawerContent={(props) => (
        <CashierDrawerContent {...props} onLogout={onLogout} />
      )}
      screenOptions={{ headerShown: false, drawerType: 'front' }}
    >
      <Drawer.Screen name="CashierTabs">
        {(props) => <CashierTabNavigator {...props} onLogout={onLogout} />}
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
