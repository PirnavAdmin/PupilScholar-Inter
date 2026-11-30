import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../features/auth/screens/LoginScreen';
import DrawerNavigator from './DrawerNavigator';
import AttendanceScreen from '../features/attendance/screens/AttendanceScreen';
import TimetableScreen from '../features/timetable/screens/TimetableScreen';
import ExamsScreen from '../features/exams/screens/ExamsScreen';
import FeesScreen from '../features/fees/screens/FeesScreen';
import NoticesScreen from '../features/notices/screens/NoticesScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';
import { colors } from '../utils/theme';

const Stack = createNativeStackNavigator();

/**
 * Root Stack Navigator
 * - headerShown: false on MainDrawer eliminates the nested header issue.
 * - Deep screens pushed onto the stack get custom branded header with back buttons.
 */
export default function StackNavigator({ isAuthenticated, onLogin, onLogout }) {
  return (
    <Stack.Navigator
      initialRouteName={isAuthenticated ? 'MainDrawer' : 'Login'}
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
      <Stack.Screen
        name="Login"
        options={{ headerShown: false }}
      >
        {(props) => <LoginScreen {...props} onLogin={onLogin} />}
      </Stack.Screen>

      <Stack.Screen
        name="MainDrawer"
        component={DrawerNavigator}
        options={{ headerShown: false }} // Avoids nested header duplicate
      />

      {/* Pushable Stack Detail Screens */}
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
      <Stack.Screen
        name="Profile"
        options={{ title: 'My Profile' }}
      >
        {(props) => <ProfileScreen {...props} onLogout={onLogout} />}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
