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
import { useKds } from '../features/canteenStaff/context/KdsContext';
import KdsDashboardScreen from '../features/canteenStaff/screens/KdsDashboardScreen';
import KdsKitchenDisplayScreen from '../features/canteenStaff/screens/KdsKitchenDisplayScreen';
import KdsOrderBoardScreen from '../features/canteenStaff/screens/KdsOrderBoardScreen';
import KdsInventoryScreen from '../features/canteenStaff/screens/KdsInventoryScreen';
import { KdsProfileScreen } from '../features/canteenStaff/screens/KdsHrScreens';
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
    title: 'OPERATIONS',
    items: [
      { label: 'Order Management', icon: 'clipboard-outline', route: 'OrdersTab', isTab: true, showBadge: true },
      { label: 'Kitchen Display (KDS)', icon: 'flame-outline', route: 'KdsTab', isTab: true, showBadge: true },
      { label: 'Verify Counter Pickup', icon: 'qr-code-outline', route: 'KdsVerifyPickup', isTab: false },
    ],
  },
  {
    title: 'INVENTORY & STOCK',
    items: [
      { label: 'Inventory Management', icon: 'cube-outline', route: 'InventoryTab', isTab: true },
      { label: 'Expiry Tracking', icon: 'warning-outline', route: 'KdsExpiryTracking', isTab: false },
      { label: 'Low Stock Alerts', icon: 'alert-circle-outline', route: 'KdsStockAlerts', isTab: false },
      { label: 'Request Restock', icon: 'send-outline', route: 'KdsStockRequests', isTab: false },
    ],
  },
  {
    title: 'WORKPLACE & HR',
    items: [
      { label: 'Attendance', icon: 'finger-print-outline', route: 'KdsAttendance', isTab: false },
      { label: 'Leave Management', icon: 'calendar-outline', route: 'KdsLeave', isTab: false },
      { label: 'Reimbursement', icon: 'cash-outline', route: 'KdsReimbursements', isTab: false },
      { label: 'Holidays', icon: 'sunny-outline', route: 'KdsHolidays', isTab: false },
    ],
  },
  {
    title: 'ACCOUNT',
    items: [
      { label: 'My Profile & Settings', icon: 'person-circle-outline', route: 'ProfileTab', isTab: true },
    ],
  },
];

function CanteenStaffTabNavigator({ navigation, onLogout }) {
  const { activeKdsCount } = useKds();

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
          else if (route.name === 'KdsTab') iconName = focused ? 'flame' : 'flame-outline';
          else if (route.name === 'OrdersTab') iconName = focused ? 'clipboard' : 'clipboard-outline';
          else if (route.name === 'InventoryTab') iconName = focused ? 'cube' : 'cube-outline';
          else if (route.name === 'ProfileTab') iconName = focused ? 'person-circle' : 'person-circle-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={KdsDashboardScreen}
        options={{ title: 'Kitchen Staff', tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="KdsTab"
        component={KdsKitchenDisplayScreen}
        options={{
          title: 'Kitchen Display (KDS)',
          tabBarLabel: 'KDS',
          tabBarBadge: activeKdsCount > 0 ? activeKdsCount : undefined,
        }}
      />
      <Tab.Screen
        name="OrdersTab"
        component={KdsOrderBoardScreen}
        options={{ title: 'Order Management', tabBarLabel: 'Orders' }}
      />
      <Tab.Screen
        name="InventoryTab"
        component={KdsInventoryScreen}
        options={{ title: 'Kitchen Inventory', tabBarLabel: 'Inventory' }}
      />
      <Tab.Screen
        name="ProfileTab"
        options={{ title: 'My Profile & Settings', tabBarLabel: 'Profile' }}
      >
        {(props) => <KdsProfileScreen {...props} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function CanteenStaffDrawerContent({ navigation, onLogout }) {
  const { user, logout } = useAuth();
  const { assignedOutlet, activeKdsCount } = useKds();

  const displayName = user?.name || user?.fullName || 'Kitchen Staff';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'KS';

  const handlePress = (item) => {
    navigation.closeDrawer();
    if (item.isTab) {
      navigation.navigate('CanteenStaffTabs', { screen: item.route });
    } else {
      navigation.navigate(item.route);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'End your Kitchen Staff session?', [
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
                Kitchen KDS • {assignedOutlet?.name || 'Canteen Kitchen'}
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
                  {item.showBadge && activeKdsCount > 0 ? (
                    <View style={styles.drawerBadge}>
                      <Text style={styles.drawerBadgeText}>{activeKdsCount}</Text>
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

export default function CanteenStaffNavigator({ onLogout }) {
  return (
    <Drawer.Navigator
      drawerContent={(props) => (
        <CanteenStaffDrawerContent {...props} onLogout={onLogout} />
      )}
      screenOptions={{ headerShown: false, drawerType: 'front' }}
    >
      <Drawer.Screen name="CanteenStaffTabs">
        {(props) => <CanteenStaffTabNavigator {...props} onLogout={onLogout} />}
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
