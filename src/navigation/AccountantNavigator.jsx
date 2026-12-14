import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { createDrawerNavigator, DrawerContentScrollView } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import AccountantModuleScreen from '../features/accountant/screens/AccountantModuleScreen';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../utils/theme';

const Drawer = createDrawerNavigator();
const GROUPS = [
  { title: 'OVERVIEW', items: [['AccountantDashboard', 'Dashboard', 'grid-outline']] },
  { title: 'FINANCE', items: [
    ['AccountantFees', 'Fee Management', 'cash-outline'],
    ['AccountantPayments', 'Payment History', 'receipt-outline'],
    ['AccountantPayroll', 'Payroll', 'wallet-outline'],
    ['AccountantReports', 'Financial Reports', 'bar-chart-outline'],
    ['AccountantReimbursements', 'Reimbursements', 'card-outline'],
  ] },
  { title: 'STAFF & CAMPUS', items: [
    ['AccountantAttendanceImpact', 'Attendance Impact', 'pulse-outline'],
    ['AccountantAttendance', 'My Attendance', 'calendar-outline'],
    ['AccountantLeave', 'Staff Leave', 'calendar-number-outline'],
    ['AccountantHolidays', 'Holidays', 'sunny-outline'],
  ] },
  { title: 'ACCOUNT', items: [
    ['AccountantProfile', 'My Profile', 'person-outline'],
    ['AccountantSettings', 'Settings', 'settings-outline'],
  ] },
];

function AccountantDrawerContent({ navigation }) {
  const { user, logout } = useAuth();
  const displayName = user?.fullName || user?.name || user?.userName || 'Accountant';
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'AC';
  const navState = navigation.getState();
  const activeRoute = navState?.routes?.[navState.index]?.name;
  const open = route => { navigation.closeDrawer(); navigation.navigate(route); };
  const signOut = () => Alert.alert('Sign Out', 'End your Accountant Portal session?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign Out', style: 'destructive', onPress: logout },
  ]);

  return <View style={styles.root}>
    <DrawerContentScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
          <View style={styles.identity}>
            <Text numberOfLines={1} style={styles.name}>{displayName}</Text>
            <Text style={styles.role}>Accountant Portal</Text>
            {!!(user?.employeeId || user?.identifier) && <Text numberOfLines={1} style={styles.id}>ID: {user.employeeId || user.identifier}</Text>}
          </View>
        </View>
        <View style={styles.portalPill}><Ionicons name="business-outline" size={14} color={colors.white} /><Text style={styles.portalPillText}>Finance workspace</Text></View>
      </View>
      <View style={styles.menu}>
        {GROUPS.map(group => <View key={group.title} style={styles.group}>
          <Text style={styles.groupTitle}>{group.title}</Text>
          {group.items.map(([route, label, icon]) => {
            const active = activeRoute === route;
            return <TouchableOpacity key={route} accessibilityRole="button" accessibilityState={{ selected: active }} activeOpacity={0.76} style={[styles.item, active && styles.itemActive]} onPress={() => open(route)}>
              <View style={[styles.itemIcon, active && styles.itemIconActive]}><Ionicons name={icon} size={19} color={active ? colors.white : colors.primary} /></View>
              <Text numberOfLines={1} style={[styles.itemLabel, active && styles.itemLabelActive]}>{label}</Text>
              {active && <Ionicons name="chevron-forward" size={16} color={colors.white} />}
            </TouchableOpacity>;
          })}
        </View>)}
      </View>
    </DrawerContentScrollView>
    <View style={styles.footer}><TouchableOpacity accessibilityRole="button" style={styles.signOut} onPress={signOut} activeOpacity={0.75}><Ionicons name="log-out-outline" size={20} color={colors.danger} /><Text style={styles.signOutText}>Sign Out</Text></TouchableOpacity></View>
  </View>;
}

export default function AccountantNavigator() {
  return <Drawer.Navigator
    drawerContent={props => <AccountantDrawerContent {...props} />}
    screenOptions={({ route }) => ({
      headerStyle: { backgroundColor: colors.primary }, headerTintColor: colors.white,
      headerTitleStyle: { fontWeight: '800', fontSize: 17 }, headerShadowVisible: false,
      drawerType: 'front', drawerStyle: { width: '84%', maxWidth: 340, backgroundColor: colors.card },
      drawerActiveTintColor: colors.white, drawerInactiveTintColor: colors.textSecondary,
      drawerActiveBackgroundColor: colors.primary, drawerLabelStyle: { fontWeight: '600' },
      drawerIcon: ({ color, size }) => <Ionicons name={GROUPS.flatMap(group => group.items).find(item => item[0] === route.name)?.[2] || 'grid-outline'} color={color} size={size} />,
    })}
  >
    {GROUPS.flatMap(group => group.items).map(([name, title]) => <Drawer.Screen key={name} name={name} component={AccountantModuleScreen} options={{ title }} />)}
  </Drawer.Navigator>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.card }, scroll: { paddingTop: 0 },
  header: { backgroundColor: colors.primary, paddingTop: 50, paddingBottom: spacing.md, paddingHorizontal: spacing.md },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2 },
  avatar: { width: 50, height: 50, borderRadius: borderRadius.full, backgroundColor: colors.secondary, borderWidth: 2, borderColor: 'rgba(255,255,255,0.48)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 18, fontWeight: '800' }, identity: { flex: 1 },
  name: { color: colors.white, fontSize: 16, fontWeight: '800' }, role: { color: colors.primaryLight, fontSize: 12, marginTop: 3 }, id: { color: 'rgba(255,255,255,0.78)', fontSize: 11, marginTop: 3 },
  portalPill: { marginTop: spacing.md, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: borderRadius.full, backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 11, paddingVertical: 7 }, portalPillText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  menu: { paddingVertical: spacing.md, paddingHorizontal: spacing.sm }, group: { marginBottom: spacing.md }, groupTitle: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1, paddingHorizontal: spacing.sm, marginBottom: 6 },
  item: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: borderRadius.md, marginBottom: 3 }, itemActive: { backgroundColor: colors.primary },
  itemIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' }, itemIconActive: { backgroundColor: 'rgba(255,255,255,0.18)' },
  itemLabel: { ...typography.body, flex: 1, fontSize: 14, fontWeight: '600' }, itemLabelActive: { color: colors.white, fontWeight: '800' },
  footer: { borderTopWidth: 1, borderTopColor: colors.border, padding: spacing.md, backgroundColor: colors.card }, signOut: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm }, signOutText: { color: colors.danger, fontSize: 14, fontWeight: '700' },
});
