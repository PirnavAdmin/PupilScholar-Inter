import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../features/auth/screens/LoginScreen';
import DrawerNavigator from './DrawerNavigator';
import DriverNavigator from './DriverNavigator';
import TransportManagerNavigator from './TransportManagerNavigator';
import FacultyNavigator from './FacultyNavigator';
import NonTeachingNavigator from './NonTeachingNavigator';
import ParentNavigator from './ParentNavigator';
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

// Teaching Staff (Faculty) context and pushable screens
import { FacultyProvider } from '../features/faculty/context/FacultyContext';
import FacultyExamDutiesScreen from '../features/faculty/screens/FacultyExamDutiesScreen';
import FacultyMyAttendanceScreen from '../features/faculty/screens/FacultyMyAttendanceScreen';
import FacultyLeaveScreen from '../features/faculty/screens/FacultyLeaveScreen';
import FacultyPayslipsScreen from '../features/faculty/screens/FacultyPayslipsScreen';
import FacultyReimbursementScreen from '../features/faculty/screens/FacultyReimbursementScreen';
import FacultyHolidaysScreen from '../features/faculty/screens/FacultyHolidaysScreen';
import FacultySettingsScreen from '../features/faculty/screens/FacultySettingsScreen';
import FacultyNotificationsScreen from '../features/faculty/screens/FacultyNotificationsScreen';
import FacultyProfileScreen from '../features/faculty/screens/FacultyProfileScreen';

// Non-Teaching Staff context and pushable screens
import { NonTeachingProvider } from '../features/nonTeaching/context/NonTeachingContext';
import NonTeachingDepartmentScreen from '../features/nonTeaching/screens/NonTeachingDepartmentScreen';
import NonTeachingAnnouncementsScreen from '../features/nonTeaching/screens/NonTeachingAnnouncementsScreen';
import NonTeachingSupportScreen from '../features/nonTeaching/screens/NonTeachingSupportScreen';
import NonTeachingPayslipsScreen from '../features/nonTeaching/screens/NonTeachingPayslipsScreen';
import NonTeachingEnquiriesScreen from '../features/nonTeaching/screens/NonTeachingEnquiriesScreen';
import NonTeachingNotificationsScreen from '../features/nonTeaching/screens/NonTeachingNotificationsScreen';
import NonTeachingSettingsScreen from '../features/nonTeaching/screens/NonTeachingSettingsScreen';

// Parent Portal context and pushable screens
import { ParentProvider } from '../features/parent/context/ParentContext';
import ParentChildrenScreen from '../features/parent/screens/ParentChildrenScreen';
import ParentChildDetailScreen from '../features/parent/screens/ParentChildDetailScreen';
import ParentExaminationsScreen from '../features/parent/screens/ParentExaminationsScreen';
import ParentPayFeeScreen from '../features/parent/screens/ParentPayFeeScreen';
import ParentTimetableScreen from '../features/parent/screens/ParentTimetableScreen';
import ParentCommunicationScreen from '../features/parent/screens/ParentCommunicationScreen';
import ParentAnnouncementsScreen from '../features/parent/screens/ParentAnnouncementsScreen';
import ParentDocumentsScreen from '../features/parent/screens/ParentDocumentsScreen';
import ParentNotificationsScreen from '../features/parent/screens/ParentNotificationsScreen';
import ParentSettingsScreen from '../features/parent/screens/ParentSettingsScreen';

import { colors } from '../utils/theme';

const Stack = createNativeStackNavigator();
const FacultyStack = createNativeStackNavigator();
const NonTeachingStack = createNativeStackNavigator();
const ParentStack = createNativeStackNavigator();

function FacultyPortalStack({ onLogout }) {
  return (
    <FacultyProvider>
      <FacultyStack.Navigator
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
        <FacultyStack.Screen name="FacultyDrawer" options={{ headerShown: false }}>
          {(props) => <FacultyNavigator {...props} onLogout={onLogout} />}
        </FacultyStack.Screen>
        <FacultyStack.Screen
          name="FacultyExamDuties"
          component={FacultyExamDutiesScreen}
          options={{ title: 'Exam & Invigilation Duties' }}
        />
        <FacultyStack.Screen
          name="FacultyMyAttendance"
          component={FacultyMyAttendanceScreen}
          options={{ title: 'My Attendance & Punch' }}
        />
        <FacultyStack.Screen
          name="FacultyLeave"
          component={FacultyLeaveScreen}
          options={{ title: 'Staff Leave Requests' }}
        />
        <FacultyStack.Screen
          name="FacultyPayslips"
          component={FacultyPayslipsScreen}
          options={{ title: 'Salary & Payslips' }}
        />
        <FacultyStack.Screen
          name="FacultyReimbursements"
          component={FacultyReimbursementScreen}
          options={{ title: 'Reimbursements & Claims' }}
        />
        <FacultyStack.Screen
          name="FacultyHolidays"
          component={FacultyHolidaysScreen}
          options={{ title: 'Holiday Calendar' }}
        />
        <FacultyStack.Screen name="FacultySettings" options={{ title: 'Settings & Security' }}>
          {(props) => <FacultySettingsScreen {...props} onLogout={onLogout} />}
        </FacultyStack.Screen>
        <FacultyStack.Screen
          name="FacultyNotifications"
          component={FacultyNotificationsScreen}
          options={{ title: 'Faculty Alerts' }}
        />
        <FacultyStack.Screen name="FacultyProfile" options={{ title: 'Faculty Profile' }}>
          {(props) => <FacultyProfileScreen {...props} onLogout={onLogout} />}
        </FacultyStack.Screen>
      </FacultyStack.Navigator>
    </FacultyProvider>
  );
}

function NonTeachingPortalStack({ onLogout }) {
  return (
    <NonTeachingProvider>
      <NonTeachingStack.Navigator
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
        <NonTeachingStack.Screen name="NonTeachingDrawer" options={{ headerShown: false }}>
          {(props) => <NonTeachingNavigator {...props} onLogout={onLogout} />}
        </NonTeachingStack.Screen>
        <NonTeachingStack.Screen
          name="NonTeachingDepartment"
          component={NonTeachingDepartmentScreen}
          options={{ title: 'Department Portal' }}
        />
        <NonTeachingStack.Screen
          name="NonTeachingAnnouncements"
          component={NonTeachingAnnouncementsScreen}
          options={{ title: 'Circulars & Notices' }}
        />
        <NonTeachingStack.Screen
          name="NonTeachingSupport"
          component={NonTeachingSupportScreen}
          options={{ title: 'Help & Support Desk' }}
        />
        <NonTeachingStack.Screen
          name="NonTeachingPayslips"
          component={NonTeachingPayslipsScreen}
          options={{ title: 'Salary & Payslips' }}
        />
        <NonTeachingStack.Screen
          name="NonTeachingEnquiries"
          component={NonTeachingEnquiriesScreen}
          options={{ title: 'Front Desk & Enquiries' }}
        />
        <NonTeachingStack.Screen
          name="NonTeachingNotifications"
          component={NonTeachingNotificationsScreen}
          options={{ title: 'Staff Alerts' }}
        />
        <NonTeachingStack.Screen name="NonTeachingSettings" options={{ title: 'Settings & Security' }}>
          {(props) => <NonTeachingSettingsScreen {...props} onLogout={onLogout} />}
        </NonTeachingStack.Screen>
      </NonTeachingStack.Navigator>
    </NonTeachingProvider>
  );
}

function ParentPortalStack({ onLogout }) {
  return (
    <ParentProvider>
      <ParentStack.Navigator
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
        <ParentStack.Screen name="ParentDrawer" options={{ headerShown: false }}>
          {(props) => <ParentNavigator {...props} onLogout={onLogout} />}
        </ParentStack.Screen>
        <ParentStack.Screen
          name="ParentChildren"
          component={ParentChildrenScreen}
          options={{ title: 'My Children' }}
        />
        <ParentStack.Screen
          name="ParentChildDetail"
          component={ParentChildDetailScreen}
          options={{ title: 'Student Profile' }}
        />
        <ParentStack.Screen
          name="ParentExaminations"
          component={ParentExaminationsScreen}
          options={{ title: 'Examinations & Hall Ticket' }}
        />
        <ParentStack.Screen
          name="ParentPayFee"
          component={ParentPayFeeScreen}
          options={{ title: 'Pay Fee Online' }}
        />
        <ParentStack.Screen
          name="ParentTimetable"
          component={ParentTimetableScreen}
          options={{ title: 'Class Timetable' }}
        />
        <ParentStack.Screen
          name="ParentCommunication"
          component={ParentCommunicationScreen}
          options={{ title: 'Teacher Communication' }}
        />
        <ParentStack.Screen
          name="ParentAnnouncements"
          component={ParentAnnouncementsScreen}
          options={{ title: 'Announcements & Events' }}
        />
        <ParentStack.Screen
          name="ParentDocuments"
          component={ParentDocumentsScreen}
          options={{ title: 'Documents & Certificates' }}
        />
        <ParentStack.Screen
          name="ParentNotifications"
          component={ParentNotificationsScreen}
          options={{ title: 'Notifications' }}
        />
        <ParentStack.Screen name="ParentSettings" options={{ title: 'Settings & Security' }}>
          {(props) => <ParentSettingsScreen {...props} onLogout={onLogout} />}
        </ParentStack.Screen>
      </ParentStack.Navigator>
    </ParentProvider>
  );
}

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
      ) : userRole === 'FACULTY' ? (
        <Stack.Screen name="FacultyPortal" options={{ headerShown: false }}>
          {() => <FacultyPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : userRole === 'NON_TEACHING' ? (
        <Stack.Screen name="NonTeachingPortal" options={{ headerShown: false }}>
          {() => <NonTeachingPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : userRole === 'PARENT' ? (
        <Stack.Screen name="ParentPortal" options={{ headerShown: false }}>
          {() => <ParentPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : (
        <>
          {/* Student Portal */}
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
