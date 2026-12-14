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
import { useInventory } from '../features/inventory/context/InventoryContext';
import InventoryHomeScreen from '../features/inventory/screens/InventoryHomeScreen';
import InventoryItemsScreen from '../features/inventory/screens/InventoryItemsScreen';
import InventoryStockInScreen from '../features/inventory/screens/InventoryStockInScreen';
import InventoryStockOutScreen from '../features/inventory/screens/InventoryStockOutScreen';
import InventoryProfileScreen from '../features/inventory/screens/InventoryProfileScreen';
import { colors, spacing, typography, borderRadius } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

const DRAWER_GROUPS = [
  {
    title: 'STORE OVERVIEW',
    items: [
      { label: 'Dashboard', icon: 'home-outline', route: 'HomeTab', isTab: true },
      { label: 'Alerts & Low Stock', icon: 'notifications-outline', route: 'InventoryNotifications', isTab: false, showBadge: true },
    ],
  },
  {
    title: 'INVENTORY OPERATIONS',
    items: [
      { label: 'Inventory Items', icon: 'cube-outline', route: 'ItemsTab', isTab: true },
      { label: 'Stock In (Receive)', icon: 'arrow-down-circle-outline', route: 'StockInTab', isTab: true },
      { label: 'Stock Out (Issue)', icon: 'arrow-up-circle-outline', route: 'StockOutTab', isTab: true },
      { label: 'Suppliers', icon: 'business-outline', route: 'InventorySuppliers', isTab: false },
      { label: 'Categories', icon: 'pricetags-outline', route: 'InventoryCategories', isTab: false },
      { label: 'Purchase Orders', icon: 'cart-outline', route: 'InventoryOrders', isTab: false },
      { label: 'Returnable Items', icon: 'return-down-back-outline', route: 'InventoryReturns', isTab: false },
      { label: 'Inventory Reports', icon: 'bar-chart-outline', route: 'InventoryReports', isTab: false },
    ],
  },
  {
    title: 'HR SELF-SERVICE',
    items: [
      { label: 'Leave Management', icon: 'calendar-outline', route: 'InventoryLeave', isTab: false },
      { label: 'My Payslips', icon: 'wallet-outline', route: 'InventoryPayslips', isTab: false },
    ],
  },
  {
    title: 'ACCOUNT',
    items: [
      { label: 'My Profile', icon: 'person-circle-outline', route: 'ProfileTab', isTab: true },
      { label: 'Settings & Sync', icon: 'settings-outline', route: 'InventorySettings', isTab: false },
    ],
  },
];

function InventoryTabNavigator({ navigation, onLogout }) {
  const { unreadAlertsCount } = useInventory();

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
        headerRight: () => (
          <TouchableOpacity
            style={styles.headerRightBtn}
            onPress={() => navigation.navigate('InventoryNotifications')}
          >
            <Ionicons name="notifications-outline" size={22} color={colors.white} />
            {unreadAlertsCount > 0 ? (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>
                  {unreadAlertsCount > 9 ? '9+' : unreadAlertsCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: styles.tabBarStyle,
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarIcon: ({ focused, color }) => {
          let iconName = 'home-outline';
          if (route.name === 'HomeTab') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'ItemsTab') iconName = focused ? 'cube' : 'cube-outline';
          else if (route.name === 'StockInTab') iconName = focused ? 'arrow-down-circle' : 'arrow-down-circle-outline';
          else if (route.name === 'StockOutTab') iconName = focused ? 'arrow-up-circle' : 'arrow-up-circle-outline';
          else if (route.name === 'ProfileTab') iconName = focused ? 'person-circle' : 'person-circle-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={InventoryHomeScreen}
        options={{ title: 'Inventory Dashboard', tabBarLabel: 'Overview' }}
      />
      <Tab.Screen
        name="ItemsTab"
        component={InventoryItemsScreen}
        options={{ title: 'Inventory Items', tabBarLabel: 'Items' }}
      />
      <Tab.Screen
        name="StockInTab"
        component={InventoryStockInScreen}
        options={{ title: 'Stock In', tabBarLabel: 'Stock In' }}
      />
      <Tab.Screen
        name="StockOutTab"
        component={InventoryStockOutScreen}
        options={{ title: 'Stock Out', tabBarLabel: 'Stock Out' }}
      />
      <Tab.Screen
        name="ProfileTab"
        options={{ title: 'My Profile', tabBarLabel: 'Profile' }}
      >
        {(props) => <InventoryProfileScreen {...props} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function InventoryDrawerContent({ navigation, onLogout }) {
  const { user, logout } = useAuth();
  const { profile, unreadAlertsCount } = useInventory();

  const displayName = profile?.name || user?.name || user?.fullName || 'Inventory Manager';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'IM';

  const handlePress = (item) => {
    navigation.closeDrawer();
    if (item.isTab) {
      navigation.navigate('InventoryTabs', { screen: item.route });
    } else {
      navigation.navigate(item.route);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'End your Inventory Portal session?', [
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
                Store Manager • {profile?.department || 'Central Stores'}
              </Text>
              <Text style={styles.drawerEmpId}>
                ID: {profile?.employeeId || user?.identifier || '--'}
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
                  {item.showBadge && unreadAlertsCount > 0 ? (
                    <View style={styles.drawerBadge}>
                      <Text style={styles.drawerBadgeText}>{unreadAlertsCount}</Text>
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

export default function InventoryNavigator({ onLogout }) {
  return (
    <Drawer.Navigator
      drawerContent={(props) => (
        <InventoryDrawerContent {...props} onLogout={onLogout} />
      )}
      screenOptions={{ headerShown: false, drawerType: 'front' }}
    >
      <Drawer.Screen name="InventoryTabs">
        {(props) => <InventoryTabNavigator {...props} onLogout={onLogout} />}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  headerMenuBtn: { marginLeft: 14, padding: 4 },
  headerRightBtn: { marginRight: 14, padding: 4, position: 'relative' },
  bellBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: colors.danger,
    borderRadius: 9,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: { color: colors.white, fontSize: 10, fontWeight: '800' },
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
    paddingHorizontal: spacing.sm,
  },
  logoutText: { ...typography.body, fontWeight: '700', color: colors.danger },
});
