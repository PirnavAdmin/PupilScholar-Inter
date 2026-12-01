import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../features/auth/screens/LoginScreen';
import DrawerNavigator from './DrawerNavigator';
import DriverNavigator from './DriverNavigator';
import TransportManagerNavigator from './TransportManagerNavigator';
import AttendanceScreen from '../features/attendance/screens/AttendanceScreen';
import TimetableScreen from '../features/timetable/screens/TimetableScreen';
import ExamsScreen from '../features/exams/screens/ExamsScreen';
import FeesScreen from '../features/fees/screens/FeesScreen';
import NoticesScreen from '../features/notices/screens/NoticesScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';

// Driver pushable detail screens
import DriverRouteScreen from '../features/driver/screens/DriverRouteScreen';
import DriverGpsScreen from '../features/driver/screens/DriverGpsScreen';
import DriverLeaveScreen from '../features/driver/screens/DriverLeaveScreen';
import DriverNotificationsScreen from '../features/driver/screens/DriverNotificationsScreen';

// Transport Manager pushable detail screens
import DriversAttendantsScreen from '../features/transport-manager/screens/DriversAttendantsScreen';
import RoutesStopsScreen from '../features/transport-manager/screens/RoutesStopsScreen';
import AssignmentsScreen from '../features/transport-manager/screens/AssignmentsScreen';
import TransportReportsScreen from '../features/transport-manager/screens/TransportReportsScreen';
import TransportAttendanceScreen from '../features/transport-manager/screens/TransportAttendanceScreen';
import TransportHolidaysScreen from '../features/transport-manager/screens/TransportHolidaysScreen';
import TransportLeaveScreen from '../features/transport-manager/screens/TransportLeaveScreen';
import TransportPayslipsScreen from '../features/transport-manager/screens/TransportPayslipsScreen';
import TransportSettingsScreen from '../features/transport-manager/screens/TransportSettingsScreen';

import { colors } from '../utils/theme';

const Stack = createNativeStackNavigator();

/**
 * Root Stack Navigator
 * - Automatically mounts the portal drawer matching userRole when authenticated.
 * - headerShown: false on Drawer screens prevents duplicate nested headers.
 */
export default function StackNavigator({
  isAuthenticated,
  userRole,
  onLogin,
  onLogout,
}) {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.primary,
        },
        headerTintColor: colors.white,
        headerTitleStyle: {
          fontWeight: '700',
        },
      }}
    >
      {!isAuthenticated ? (
        <Stack.Screen name="Login" options={{ headerShown: false }}>
          {(props) => <LoginScreen {...props} onLogin={onLogin} />}
        </Stack.Screen>
      ) : userRole === 'DRIVER' ? (
        <>
          <Stack.Screen
            name="DriverDrawer"
            component={DriverNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="DriverRoute"
            component={DriverRouteScreen}
            options={{ title: 'Assigned Route' }}
          />
          <Stack.Screen
            name="DriverGps"
            component={DriverGpsScreen}
            options={{ title: 'Live GPS Tracking' }}
          />
          <Stack.Screen
            name="DriverLeave"
            component={DriverLeaveScreen}
            options={{ title: 'Leave Management' }}
          />
          <Stack.Screen
            name="DriverNotifications"
            component={DriverNotificationsScreen}
            options={{ title: 'Driver Alerts' }}
          />
        </>
      ) : userRole === 'TRANSPORT_MANAGER' ? (
        <>
          <Stack.Screen
            name="TransportManagerDrawer"
            component={TransportManagerNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="TMDrivers"
            component={DriversAttendantsScreen}
            options={{ title: 'Drivers & Attendants' }}
          />
          <Stack.Screen
            name="TMRoutes"
            component={RoutesStopsScreen}
            options={{ title: 'Routes & Stops' }}
          />
          <Stack.Screen
            name="TMAssignments"
            component={AssignmentsScreen}
            options={{ title: 'Transport Assignments' }}
          />
          <Stack.Screen
            name="TMReports"
            component={TransportReportsScreen}
            options={{ title: 'Transport Reports' }}
          />
          <Stack.Screen
            name="TMAttendance"
            component={TransportAttendanceScreen}
            options={{ title: 'My Attendance' }}
          />
          <Stack.Screen
            name="TMHolidays"
            component={TransportHolidaysScreen}
            options={{ title: 'Upcoming Holidays' }}
          />
          <Stack.Screen
            name="TMLeave"
            component={TransportLeaveScreen}
            options={{ title: 'Staff Leave' }}
          />
          <Stack.Screen
            name="TMPayslips"
            component={TransportPayslipsScreen}
            options={{ title: 'Salary & Payslips' }}
          />
          <Stack.Screen
            name="TMSettings"
            component={TransportSettingsScreen}
            options={{ title: 'Settings' }}
          />
        </>
      ) : (
        <>
          {/* Student / Teaching Staff Portal (Teammates) */}
          <Stack.Screen
            name="MainDrawer"
            component={DrawerNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Attendance"
            component={AttendanceScreen}
            options={{ title: 'Attendance' }}
          />
          <Stack.Screen
            name="Timetable"
            component={TimetableScreen}
            options={{ title: 'Timetable' }}
          />
          <Stack.Screen
            name="Exams"
            component={ExamsScreen}
            options={{ title: 'Examinations' }}
          />
          <Stack.Screen
            name="Fees"
            component={FeesScreen}
            options={{ title: 'Fee Status' }}
          />
          <Stack.Screen
            name="Notices"
            component={NoticesScreen}
            options={{ title: 'Notice Board' }}
          />
          <Stack.Screen name="Profile" options={{ title: 'My Profile' }}>
            {(props) => <ProfileScreen {...props} onLogout={onLogout} />}
          </Stack.Screen>
        </>
      )}
    </Stack.Navigator>
  );
}
