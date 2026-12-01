import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import TransportDashboardScreen from '../features/transport-manager/screens/TransportDashboardScreen';
import FleetVehiclesScreen from '../features/transport-manager/screens/FleetVehiclesScreen';
import DriversAttendantsScreen from '../features/transport-manager/screens/DriversAttendantsScreen';
import RoutesStopsScreen from '../features/transport-manager/screens/RoutesStopsScreen';
import AssignmentsScreen from '../features/transport-manager/screens/AssignmentsScreen';
import OperationsTripsGpsScreen from '../features/transport-manager/screens/OperationsTripsGpsScreen';
import TransportReportsScreen from '../features/transport-manager/screens/TransportReportsScreen';
import TransportProfileScreen from '../features/transport-manager/screens/TransportProfileScreen';
import { colors } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

function TransportManagerBottomTabs() {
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
          let iconName = 'grid-outline';
          if (route.name === 'TMOverviewTab') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'TMFleetTab') {
            iconName = focused ? 'bus' : 'bus-outline';
          } else if (route.name === 'TMOperationsTab') {
            iconName = focused ? 'navigate' : 'navigate-outline';
          } else if (route.name === 'TMProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="TMOverviewTab"
        component={TransportDashboardScreen}
        options={{ tabBarLabel: 'Overview' }}
      />
      <Tab.Screen
        name="TMFleetTab"
        component={FleetVehiclesScreen}
        options={{ tabBarLabel: 'Fleet' }}
      />
      <Tab.Screen
        name="TMOperationsTab"
        component={OperationsTripsGpsScreen}
        options={{ tabBarLabel: 'Ops & GPS' }}
      />
      <Tab.Screen
        name="TMProfileTab"
        component={TransportProfileScreen}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}

export default function TransportManagerNavigator() {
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
        name="TMDashboard"
        component={TransportManagerBottomTabs}
        options={{
          title: 'Transport Manager',
          drawerLabel: 'Dashboard Overview',
          drawerIcon: ({ color }) => <Ionicons name="grid-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="TMFleetDrawer"
        component={FleetVehiclesScreen}
        options={{
          title: 'Vehicles & Maintenance',
          drawerLabel: 'Fleet & Maintenance',
          drawerIcon: ({ color }) => <Ionicons name="bus-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="TMDriversDrawer"
        component={DriversAttendantsScreen}
        options={{
          title: 'Drivers & Attendants',
          drawerLabel: 'Drivers & Attendants',
          drawerIcon: ({ color }) => <Ionicons name="id-card-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="TMRoutesDrawer"
        component={RoutesStopsScreen}
        options={{
          title: 'Routes & Stops',
          drawerLabel: 'Routes Management',
          drawerIcon: ({ color }) => <Ionicons name="map-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="TMAssignmentsDrawer"
        component={AssignmentsScreen}
        options={{
          title: 'Transport Assignments',
          drawerLabel: 'Vehicle & Student Assign',
          drawerIcon: ({ color }) => <Ionicons name="git-compare-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="TMOperationsDrawer"
        component={OperationsTripsGpsScreen}
        options={{
          title: 'Trips & Live GPS',
          drawerLabel: 'Operations & GPS',
          drawerIcon: ({ color }) => <Ionicons name="navigate-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="TMReportsDrawer"
        component={TransportReportsScreen}
        options={{
          title: 'Transport Reports',
          drawerLabel: 'Fleet Reports',
          drawerIcon: ({ color }) => <Ionicons name="bar-chart-outline" size={22} color={color} />,
        }}
      />
      <Drawer.Screen
        name="TMProfileDrawer"
        component={TransportProfileScreen}
        options={{
          title: 'Manager Profile',
          drawerLabel: 'Profile',
          drawerIcon: ({ color }) => <Ionicons name="person-outline" size={22} color={color} />,
        }}
      />
    </Drawer.Navigator>
  );
}
