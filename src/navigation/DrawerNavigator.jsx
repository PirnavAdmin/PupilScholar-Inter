import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import BottomTabNavigator from './BottomTabNavigator';
import ExamsScreen from '../features/exams/screens/ExamsScreen';
import FeesScreen from '../features/fees/screens/FeesScreen';
import NoticesScreen from '../features/notices/screens/NoticesScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';
import AttendanceScreen from '../features/attendance/screens/AttendanceScreen';
import TimetableScreen from '../features/timetable/screens/TimetableScreen';
import { colors } from '../utils/theme';

const Drawer = createDrawerNavigator();

/**
 * Drawer Navigator
 * Wraps Bottom Tabs as the root "Dashboard" screen, plus drawer routes.
 * Headers are configured here with Navy Primary theme.
 */
export default function DrawerNavigator() {
  return (
    <Drawer.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.primary,
        },
        headerTintColor: colors.white,
        headerTitleStyle: {
          fontWeight: '700',
        },
        drawerActiveTintColor: colors.success, // #28a745
        drawerInactiveTintColor: colors.text,
        drawerLabelStyle: {
          fontSize: 14,
          fontWeight: '600',
          marginLeft: -16,
        },
      }}
    >
      <Drawer.Screen
        name="Dashboard"
        component={BottomTabNavigator}
        options={{
          title: 'PupilScholar-Inter',
          drawerLabel: 'Home Dashboard',
          drawerIcon: ({ color }) => (
            <Ionicons name="grid-outline" size={22} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Attendance"
        component={AttendanceScreen}
        options={{
          title: 'Attendance Records',
          drawerLabel: 'Attendance',
          drawerIcon: ({ color }) => (
            <Ionicons name="calendar-outline" size={22} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Timetable"
        component={TimetableScreen}
        options={{
          title: 'Class Timetable',
          drawerLabel: 'Timetable',
          drawerIcon: ({ color }) => (
            <Ionicons name="time-outline" size={22} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Exams"
        component={ExamsScreen}
        options={{
          title: 'Examinations & Marks',
          drawerLabel: 'Exams & Marks',
          drawerIcon: ({ color }) => (
            <Ionicons name="ribbon-outline" size={22} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Fees"
        component={FeesScreen}
        options={{
          title: 'Fee Status & Receipts',
          drawerLabel: 'Fee Details',
          drawerIcon: ({ color }) => (
            <Ionicons name="card-outline" size={22} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Notices"
        component={NoticesScreen}
        options={{
          title: 'Campus Notice Board',
          drawerLabel: 'Notices & Circulars',
          drawerIcon: ({ color }) => (
            <Ionicons name="notifications-outline" size={22} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'My Profile',
          drawerLabel: 'Profile',
          drawerIcon: ({ color }) => (
            <Ionicons name="person-outline" size={22} color={color} />
          ),
        }}
      />
    </Drawer.Navigator>
  );
}
