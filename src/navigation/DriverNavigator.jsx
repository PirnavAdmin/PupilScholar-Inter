import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import DriverHomeScreen from '../features/driver/screens/DriverHomeScreen';
import DriverTripsScreen from '../features/driver/screens/DriverTripsScreen';
import DriverStudentsScreen from '../features/driver/screens/DriverStudentsScreen';
import DriverRouteScreen from '../features/driver/screens/DriverRouteScreen';
import DriverGpsScreen from '../features/driver/screens/DriverGpsScreen';
import DriverAttendanceScreen from '../features/driver/screens/DriverAttendanceScreen';
import DriverLeaveScreen from '../features/driver/screens/DriverLeaveScreen';
import DriverNotificationsScreen from '../features/driver/screens/DriverNotificationsScreen';
import DriverProfileSettingsScreen from '../features/driver/screens/DriverProfileSettingsScreen';
import { colors } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

function DriverBottomTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false, // Drawer renders the unified top bar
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
          let iconName = 'home-outline';
          if (route.name === 'DriverHomeTab') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'DriverTripsTab') {
            iconName = focused ? 'bus' : 'bus-outline';
          } else if (route.name === 'DriverStudentsTab') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'DriverProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="DriverHomeTab"
        component={DriverHomeScreen}
        options={{ tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="DriverTripsTab"
        component={DriverTripsScreen}
        options={{ tabBarLabel: 'Trips' }}
      />
      <Tab.Screen
        name="DriverStudentsTab"
        component={DriverStudentsScreen}
        options={{ tabBarLabel: 'Boarding' }}
      />
      <Tab.Screen
        name="DriverProfileTab"
        component={DriverProfileSettingsScreen}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}

export default function DriverNavigator() {
  return (
    <Drawer.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
        drawerActiveTintColor: colors.success, // #28a745
        drawerInactiveTintColor: colors.text,
        drawerLabelStyle: { fontSize: 14, fontWeight: '600', marginLeft: -16 },
      }}
    >
      <Drawer.Screen
        name="DriverDashboard"
        component={DriverBottomTabs}
        options={{
          title: 'Driver Portal',
          drawerLabel: 'Home Dashboard',
          drawerIcon: ({ color }) => <Ionicons name="grid-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="DriverTripsDrawer"
        component={DriverTripsScreen}
        options={{
          title: 'My Trips',
          drawerLabel: 'Trips (Start / End)',
          drawerIcon: ({ color }) => <Ionicons name="bus-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="DriverRouteDrawer"
        component={DriverRouteScreen}
        options={{
          title: 'Assigned Route',
          drawerLabel: 'Route & Stops',
          drawerIcon: ({ color }) => <Ionicons name="map-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="DriverStudentsDrawer"
        component={DriverStudentsScreen}
        options={{
          title: 'Student Boarding',
          drawerLabel: 'Boarding Roster',
          drawerIcon: ({ color }) => <Ionicons name="people-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="DriverGpsDrawer"
        component={DriverGpsScreen}
        options={{
          title: 'Live GPS Tracking',
          drawerLabel: 'Live GPS',
          drawerIcon: ({ color }) => <Ionicons name="navigate-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="DriverAttendanceDrawer"
        component={DriverAttendanceScreen}
        options={{
          title: 'Driver Attendance',
          drawerLabel: 'Duty Check-In/Out',
          drawerIcon: ({ color }) => <Ionicons name="time-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="DriverLeaveDrawer"
        component={DriverLeaveScreen}
        options={{
          title: 'Leave Management',
          drawerLabel: 'Apply & View Leave',
          drawerIcon: ({ color }) => <Ionicons name="calendar-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="DriverNotificationsDrawer"
        component={DriverNotificationsScreen}
        options={{
          title: 'Driver Alerts',
          drawerLabel: 'Notifications',
          drawerIcon: ({ color }) => <Ionicons name="notifications-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="DriverProfileDrawer"
        component={DriverProfileSettingsScreen}
        options={{
          title: 'Profile & Settings',
          drawerLabel: 'Profile & Settings',
          drawerIcon: ({ color }) => <Ionicons name="person-outline" size={22} color={color} />,
        }}
      />
    </Drawer.Navigator>
  );
}
