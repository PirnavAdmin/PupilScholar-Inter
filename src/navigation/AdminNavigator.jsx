import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { createDrawerNavigator, DrawerContentScrollView } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import AdminModuleScreen from '../features/admin/screens/AdminModuleScreen';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../utils/theme';

const Drawer = createDrawerNavigator();
const GROUPS = [
  { title: 'OVERVIEW', items: [['AdminDashboard', 'Dashboard', 'grid-outline']] },
  { title: 'ACADEMIC', items: [
    ['AdminGroups', 'Group Management', 'people-circle-outline'], ['AdminSubjects', 'Subject Management', 'book-outline'],
    ['AdminAcademics', 'Academic Overview', 'school-outline'], ['AdminSyllabus', 'Syllabus', 'reader-outline'],
    ['AdminSections', 'Section & Room', 'business-outline'], ['AdminTimetable', 'Timetable', 'calendar-outline'],
    ['AdminCalendar', 'Academic Calendar', 'today-outline'], ['AdminHolidays', 'Holiday Management', 'sunny-outline'],
    ['AdminInventory', 'Inventory Management', 'cube-outline'],
  ] },
  { title: 'STUDENT', items: [
    ['AdminAdmissions', 'Student Admission', 'person-add-outline'], ['AdminStudents', 'Student Management', 'people-outline'],
    ['AdminSectionAllocation', 'Section Allocation', 'git-branch-outline'], ['AdminAttendance', 'Attendance', 'checkmark-done-outline'],
    ['AdminPromotion', 'Promotion', 'trending-up-outline'], ['AdminTransport', 'Transport', 'bus-outline'],
  ] },
  { title: 'STAFF', items: [
    ['AdminStaff', 'Staff Management', 'briefcase-outline'], ['AdminDepartments', 'Department & Designation', 'layers-outline'],
    ['AdminStaffAttendance', 'Staff Attendance', 'time-outline'], ['AdminStaffLeave', 'Staff Leave Management', 'calendar-clear-outline'],
    ['AdminReimbursements', 'Staff Reimbursements', 'receipt-outline'],
  ] },
  { title: 'EXAMINATIONS', items: [
    ['AdminExaminations', 'Examination', 'school-outline'], ['AdminMarks', 'Marks Evaluation', 'create-outline'],
    ['AdminResults', 'Results', 'stats-chart-outline'],
  ] },
  { title: 'FINANCE', items: [
    ['AdminFees', 'Fee Management', 'cash-outline'], ['AdminPayroll', 'Payroll', 'wallet-outline'],
    ['AdminReimbursement', 'Reimbursement', 'card-outline'],
  ] },
  { title: 'DOCUMENTS & REPORTS', items: [
    ['AdminCertificates', 'Certificates', 'document-text-outline'], ['AdminReports', 'Reports & Analytics', 'bar-chart-outline'],
  ] },
  { title: 'CAMPUS SERVICES', items: [
    ['AdminHostel', 'Hostel Management', 'bed-outline'], ['AdminCanteen', 'Canteen Management', 'restaurant-outline'],
  ] },
  { title: 'ADMINISTRATION', items: [['AdminSettings', 'Settings', 'settings-outline']] },
];
const ALL_ITEMS = GROUPS.flatMap(group => group.items);

function Content({ navigation }) {
  const { user, logout } = useAuth();
  const name = user?.fullName || user?.FullName || user?.name || user?.userName || 'Administrator';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'AD';
  const state = navigation.getState();
  const active = state?.routes?.[state.index]?.name;
  return <View style={styles.root}>
    <DrawerContentScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.header}>
        <View style={styles.identityRow}><View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View><View style={styles.identity}><Text numberOfLines={1} style={styles.name}>{name}</Text><Text style={styles.role}>Administrator Portal</Text></View></View>
        <View style={styles.campusPill}><Ionicons name="business-outline" size={15} color={colors.white}/><Text style={styles.pillText}>Campus workspace</Text></View>
      </View>
      <View style={styles.menu}>{GROUPS.map(group => <View key={group.title} style={styles.group}>
        <Text style={styles.groupTitle}>{group.title}</Text>
        {group.items.map(([route, label, icon]) => { const selected = active === route; return <TouchableOpacity key={route} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => { navigation.closeDrawer(); navigation.navigate(route); }} style={[styles.item, selected && styles.active]}>
          <View style={[styles.iconBox, selected && styles.iconActive]}><Ionicons name={icon} size={19} color={selected ? colors.white : colors.primary}/></View><Text numberOfLines={1} style={[styles.label, selected && styles.labelActive]}>{label}</Text>{selected && <Ionicons name="chevron-forward" size={16} color={colors.white}/>}
        </TouchableOpacity>; })}
      </View>)}</View>
    </DrawerContentScrollView>
    <View style={styles.footer}><TouchableOpacity style={styles.signOut} onPress={() => Alert.alert('Sign Out', 'End your Admin Portal session?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign Out', style: 'destructive', onPress: logout }])}><Ionicons name="log-out-outline" size={20} color={colors.danger}/><Text style={styles.signOutText}>Sign Out</Text></TouchableOpacity></View>
  </View>;
}

export default function AdminNavigator() {
  return <Drawer.Navigator drawerContent={props => <Content {...props}/>} screenOptions={({ route }) => ({
    headerStyle: { backgroundColor: colors.primary }, headerTintColor: colors.white, headerTitleStyle: { fontWeight: '800', fontSize: 17 }, headerShadowVisible: false,
    drawerType: 'front', drawerStyle: { width: '86%', maxWidth: 360, backgroundColor: colors.card },
    drawerActiveTintColor: colors.white, drawerActiveBackgroundColor: colors.primary,
    drawerIcon: ({ color, size }) => <Ionicons name={ALL_ITEMS.find(item => item[0] === route.name)?.[2] || 'grid-outline'} color={color} size={size}/>,
  })}>
    {ALL_ITEMS.map(([name, title]) => <Drawer.Screen key={name} name={name} component={AdminModuleScreen} options={{ title }}/ >)}
  </Drawer.Navigator>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.card }, scroll: { paddingTop: 0 }, header: { backgroundColor: colors.primary, paddingTop: 48, paddingBottom: spacing.md, paddingHorizontal: spacing.md },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2 }, avatar: { width: 48, height: 48, borderRadius: borderRadius.full, backgroundColor: colors.secondary, borderWidth: 2, borderColor: 'rgba(255,255,255,.5)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 17, fontWeight: '800' }, identity: { flex: 1 }, name: { color: colors.white, fontSize: 16, fontWeight: '800' }, role: { color: colors.primaryLight, fontSize: 12, marginTop: 3 },
  campusPill: { marginTop: spacing.md, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: borderRadius.full, backgroundColor: 'rgba(255,255,255,.16)', paddingHorizontal: 11, paddingVertical: 7 }, pillText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  menu: { paddingVertical: spacing.md, paddingHorizontal: spacing.sm }, group: { marginBottom: spacing.sm + 2 }, groupTitle: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1, paddingHorizontal: spacing.sm, marginBottom: 6 },
  item: { minHeight: 47, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: borderRadius.md, marginBottom: 3 }, active: { backgroundColor: colors.primary },
  iconBox: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' }, iconActive: { backgroundColor: 'rgba(255,255,255,.18)' }, label: { ...typography.body, flex: 1, fontSize: 14, fontWeight: '600' }, labelActive: { color: colors.white, fontWeight: '800' },
  footer: { borderTopWidth: 1, borderTopColor: colors.border, padding: spacing.md, backgroundColor: colors.card }, signOut: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm }, signOutText: { color: colors.danger, fontSize: 14, fontWeight: '700' },
});
