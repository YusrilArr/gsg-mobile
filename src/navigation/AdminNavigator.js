import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminBookingsScreen from '../screens/admin/AdminBookingsScreen';
import AdminCustomersScreen from '../screens/admin/AdminCustomersScreen';
import AdminScheduleScreen from '../screens/admin/AdminScheduleScreen';
import AdminLaporanScreen from '../screens/admin/AdminLaporanScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

export default function AdminNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          const icons = {
            Dashboard: 'grid',
            Booking: 'receipt',
            Pelanggan: 'people',
            Jadwal: 'calendar',
            Laporan: 'document-text',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: { backgroundColor: COLORS.backgroundAlt, borderTopColor: COLORS.border },
        headerStyle: { backgroundColor: COLORS.backgroundAlt },
        headerTintColor: COLORS.textPrimary,
        headerShown: true,
      })}
    >
      <Tab.Screen name="Dashboard" component={AdminDashboardScreen} />
      <Tab.Screen name="Booking" component={AdminBookingsScreen} />
      <Tab.Screen name="Pelanggan" component={AdminCustomersScreen} />
      <Tab.Screen name="Jadwal" component={AdminScheduleScreen} />
      <Tab.Screen name="Laporan" component={AdminLaporanScreen} />
    </Tab.Navigator>
  );
}
