import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  createDrawerNavigator,
  DrawerContentScrollView,
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import ExamCellHomeScreen from '../features/exam-cell/screens/ExamCellHomeScreen';
import ExamCellExamsScreen from '../features/exam-cell/screens/ExamCellExamsScreen';
import ExamCellMarksScreen from '../features/exam-cell/screens/ExamCellMarksScreen';
import ExamCellResultsScreen from '../features/exam-cell/screens/ExamCellResultsScreen';
import ExamCellAttendanceScreen from '../features/exam-cell/screens/ExamCellAttendanceScreen';
import ExamCellCertificatesScreen from '../features/exam-cell/screens/ExamCellCertificatesScreen';
import ExamCellPromotionsScreen from '../features/exam-cell/screens/ExamCellPromotionsScreen';
import ExamCellHolidaysReportsScreen from '../features/exam-cell/screens/ExamCellHolidaysReportsScreen';
import ExamCellProfileSettingsScreen from '../features/exam-cell/screens/ExamCellProfileSettingsScreen';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, borderRadius } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

function ExamCellBottomTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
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
          let iconName = 'grid-outline';
          if (route.name === 'ExamCellHomeTab') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'ExamCellExamsTab') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'ExamCellMarksTab') {
            iconName = focused ? 'create' : 'create-outline';
          } else if (route.name === 'ExamCellResultsTab') {
            iconName = focused ? 'ribbon' : 'ribbon-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="ExamCellHomeTab"
        component={ExamCellHomeScreen}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="ExamCellExamsTab"
        component={ExamCellExamsScreen}
        options={{ tabBarLabel: 'Exams' }}
      />
      <Tab.Screen
        name="ExamCellMarksTab"
        component={ExamCellMarksScreen}
        options={{ tabBarLabel: 'Marks' }}
      />
      <Tab.Screen
        name="ExamCellResultsTab"
        component={ExamCellResultsScreen}
        options={{ tabBarLabel: 'Results' }}
      />
    </Tab.Navigator>
  );
}

const DRAWER_SECTIONS = [
  {
    header: 'OVERVIEW',
    items: [
      { name: 'ExamCellDashboard', label: 'Dashboard', icon: 'grid-outline' },
    ],
  },
  {
    header: 'EXAMINATIONS',
    items: [
      { name: 'ExamCellExamsDrawer', label: 'Examination & Halls', icon: 'calendar-outline' },
    ],
  },
  {
    header: 'MARKS & RESULTS',
    items: [
      { name: 'ExamCellMarksDrawer', label: 'Marks Entry & Verify', icon: 'create-outline' },
      { name: 'ExamCellResultsDrawer', label: 'Results', icon: 'ribbon-outline' },
    ],
  },
  {
    header: 'STUDENT OPERATIONS',
    items: [
      { name: 'ExamCellAttendanceDrawer', label: 'Attendance & My Punch', icon: 'people-outline' },
      { name: 'ExamCellCertificatesDrawer', label: 'Certificates', icon: 'document-text-outline' },
      { name: 'ExamCellPromotionsDrawer', label: 'Promotions', icon: 'trending-up-outline' },
      { name: 'ExamCellHolidaysReportsDrawer', label: 'Holidays & Reports', icon: 'bar-chart-outline' },
    ],
  },
  {
    header: 'REPORTS & ACCOUNT',
    items: [
      { name: 'ExamCellProfileDrawer', label: 'My Profile & Settings', icon: 'person-outline' },
    ],
  },
];

function CustomExamCellDrawerContent(props) {
  const { state, navigation } = props;
  const { user, logout } = useAuth();
  const activeRouteName = state.routes[state.index]?.name;

  const displayName = user?.name || 'E2E ExamCell';
  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of Exam Cell Portal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <View style={styles.drawerWrapper}>
      <View style={styles.drawerHeader}>
        <View style={styles.brandIcon}>
          <Ionicons name="document-text" size={22} color={colors.white} />
        </View>
        <View>
          <Text style={styles.brandTitle}>EXAM CELL PORTAL</Text>
          <Text style={styles.brandSub}>Examination Incharge</Text>
        </View>
      </View>

      <DrawerContentScrollView {...props} contentContainerStyle={styles.scrollContent}>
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
                  style={[styles.drawerItem, isActive && styles.drawerItemActive]}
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
              Examination Incharge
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

export default function ExamCellNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomExamCellDrawerContent {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Drawer.Screen
        name="ExamCellDashboard"
        component={ExamCellBottomTabs}
        options={{ title: 'Exam Cell Dashboard' }}
      />
      <Drawer.Screen
        name="ExamCellExamsDrawer"
        component={ExamCellExamsScreen}
        options={{ title: 'Examination & Halls' }}
      />
      <Drawer.Screen
        name="ExamCellMarksDrawer"
        component={ExamCellMarksScreen}
        options={{ title: 'Marks Entry & Verify' }}
      />
      <Drawer.Screen
        name="ExamCellResultsDrawer"
        component={ExamCellResultsScreen}
        options={{ title: 'Results' }}
      />
      <Drawer.Screen
        name="ExamCellAttendanceDrawer"
        component={ExamCellAttendanceScreen}
        options={{ title: 'Attendance' }}
      />
      <Drawer.Screen
        name="ExamCellCertificatesDrawer"
        component={ExamCellCertificatesScreen}
        options={{ title: 'Certificates' }}
      />
      <Drawer.Screen
        name="ExamCellPromotionsDrawer"
        component={ExamCellPromotionsScreen}
        options={{ title: 'Promotions' }}
      />
      <Drawer.Screen
        name="ExamCellHolidaysReportsDrawer"
        component={ExamCellHolidaysReportsScreen}
        options={{ title: 'Holidays & Exam Reports' }}
      />
      <Drawer.Screen
        name="ExamCellProfileDrawer"
        component={ExamCellProfileSettingsScreen}
        options={{ title: 'My Profile & Settings' }}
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
    fontSize: 14,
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
