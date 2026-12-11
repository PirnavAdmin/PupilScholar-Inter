import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { createDrawerNavigator, DrawerContentScrollView } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import BottomTabNavigator from './BottomTabNavigator';
import ExamsScreen from '../features/exams/screens/ExamsScreen';
import FeesScreen from '../features/fees/screens/FeesScreen';
import NoticesScreen from '../features/notices/screens/NoticesScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';
import AttendanceScreen from '../features/attendance/screens/AttendanceScreen';
import TimetableScreen from '../features/timetable/screens/TimetableScreen';
import StudentSyllabusScreen from '../features/exams/screens/StudentSyllabusScreen';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../utils/theme';

const Drawer = createDrawerNavigator();
const MENU_GROUPS = [
  { title: 'MAIN', items: [{ label: 'Dashboard', icon: 'home-outline', route: 'Dashboard', tab: 'HomeTab' }] },
  { title: 'STUDENT & ACADEMICS', items: [
    { label: 'Attendance', icon: 'calendar-outline', route: 'Attendance' },
    { label: 'Timetable', icon: 'time-outline', route: 'Timetable' },
    { label: 'My Syllabus', icon: 'book-outline', route: 'Syllabus' },
    { label: 'Exams & Marks', icon: 'ribbon-outline', route: 'Exams' },
  ] },
  { title: 'SERVICES', items: [
    { label: 'Campus Canteen', icon: 'restaurant-outline', route: 'StudentCanteen' },
    { label: 'Fee Details', icon: 'card-outline', route: 'Fees' },
    { label: 'Notices & Circulars', icon: 'notifications-outline', route: 'Notices' },
    { label: 'My Profile', icon: 'person-circle-outline', route: 'Profile' },
  ] },
];

function StudentDrawerContent({ navigation }) {
  const { studentProfile, logout } = useAuth();
  const displayName = studentProfile?.studentName || 'Student';
  const details = [studentProfile?.academicLevelName, studentProfile?.groupName, studentProfile?.programName].filter(Boolean).join(' / ') || 'Student Portal';
  const recordId = studentProfile?.admissionNo || studentProfile?.rollNo || '--';
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'ST';
  const currentRoute = navigation.getState()?.routes?.[navigation.getState()?.index]?.name;

  const openItem = (item) => {
    navigation.closeDrawer();
    if (item.tab) navigation.navigate(item.route, { screen: item.tab });
    else navigation.navigate(item.route);
  };
  const signOut = () => Alert.alert('Sign Out', 'End your Student Portal session?', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign Out', style: 'destructive', onPress: logout },
  ]);

  return (
    <View style={styles.drawerRoot}>
      <DrawerContentScrollView contentContainerStyle={styles.drawerScroll}>
        <View style={styles.drawerHeader}>
          <View style={styles.headerTop}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
            <View style={styles.headerText}>
              <Text style={styles.drawerName} numberOfLines={1}>{displayName}</Text>
              <Text style={styles.drawerRole} numberOfLines={1}>{details}</Text>
              <Text style={styles.drawerId} numberOfLines={1}>Admission No: {recordId}</Text>
            </View>
          </View>
        </View>
        <View style={styles.menuBody}>
          {MENU_GROUPS.map((group) => (
            <View key={group.title} style={styles.groupBlock}>
              <Text style={styles.groupTitle}>{group.title}</Text>
              {group.items.map((item) => {
                const active = currentRoute === item.route;
                return (
                  <TouchableOpacity key={item.route} style={[styles.menuRow, active && styles.menuRowActive]} onPress={() => openItem(item)} activeOpacity={0.78}>
                    <Ionicons name={item.icon} size={20} color={active ? colors.white : colors.primary} />
                    <Text style={[styles.menuLabel, active && styles.menuLabelActive]} numberOfLines={1}>{item.label}</Text>
                    {active ? <Ionicons name="chevron-forward" size={16} color={colors.white} /> : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      </DrawerContentScrollView>
      <View style={styles.drawerFooter}>
        <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function DrawerNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <StudentDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
        drawerType: 'front',
        drawerActiveTintColor: colors.white,
        drawerActiveBackgroundColor: colors.primary,
      }}
    >
      <Drawer.Screen name="Dashboard" component={BottomTabNavigator} options={{ title: 'PupilScholar-Inter', headerTitle: 'Student Portal', drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="Attendance" component={AttendanceScreen} options={{ title: 'Attendance Records', drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="Timetable" component={TimetableScreen} options={{ title: 'Class Timetable', drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="Syllabus" component={StudentSyllabusScreen} options={{ title: 'My Syllabus', drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="Exams" component={ExamsScreen} options={{ title: 'Examinations & Marks', drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="Fees" component={FeesScreen} options={{ title: 'Fee Status & Receipts', drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="Notices" component={NoticesScreen} options={{ title: 'Campus Notice Board', drawerItemStyle: { display: 'none' } }} />
      <Drawer.Screen name="Profile" component={ProfileScreen} options={{ title: 'My Profile', drawerItemStyle: { display: 'none' } }} />
    </Drawer.Navigator>
  );
}

const styles = StyleSheet.create({
  drawerRoot: { flex: 1, backgroundColor: colors.card },
  drawerScroll: { paddingTop: 0 },
  drawerHeader: { backgroundColor: colors.primary, paddingTop: 48, paddingBottom: spacing.md, paddingHorizontal: spacing.md },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: { width: 50, height: 50, borderRadius: borderRadius.full, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)' },
  avatarText: { color: colors.white, fontWeight: '800', fontSize: 18 },
  headerText: { flex: 1 },
  drawerName: { ...typography.subtitle, color: colors.white, fontSize: 16 },
  drawerRole: { ...typography.caption, color: colors.primaryLight, marginTop: 2 },
  drawerId: { ...typography.caption, color: 'rgba(255,255,255,0.75)', fontSize: 11, marginTop: 3 },
  menuBody: { paddingVertical: spacing.md, paddingHorizontal: spacing.sm },
  groupBlock: { marginBottom: spacing.md },
  groupTitle: { fontSize: 11, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.8, paddingHorizontal: spacing.sm, marginBottom: 6 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 12, paddingHorizontal: spacing.sm, borderRadius: borderRadius.md, marginBottom: 3 },
  menuRowActive: { backgroundColor: colors.primary },
  menuLabel: { ...typography.body, fontSize: 14, fontWeight: '600', color: colors.text, flex: 1 },
  menuLabelActive: { color: colors.white, fontWeight: '700' },
  drawerFooter: { borderTopWidth: 1, borderTopColor: colors.border, padding: spacing.md, backgroundColor: colors.card },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 9, paddingHorizontal: spacing.sm },
  logoutText: { ...typography.body, fontWeight: '700', color: colors.danger },
});
