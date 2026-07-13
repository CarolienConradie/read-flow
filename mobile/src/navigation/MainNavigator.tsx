import React, { lazy, Suspense } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../types';
import { Colors, Typography } from '../constants/theme';

const HomeDashboardScreen = lazy(() => import('../screens/HomeDashboardScreen'));
const ProfileScreen = lazy(() => import('../screens/ProfileScreen'));
const SessionNavigator = lazy(() => import('./SessionNavigator'));
const AnalyticsScreen = lazy(() => import('../screens/AnalyticsScreen'));

function LazyLoader() {
  return (
    <View style={{ flex: 1, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="small" color={Colors.accent} />
    </View>
  );
}

const Tab = createBottomTabNavigator<MainTabParamList>();

interface TabIconProps {
  label: string;
  focused: boolean;
}

const TAB_ICONS: Record<string, string> = {
  Home: '◉',
  Session: '▶',
  Analytics: '◈',
  Profile: '○',
};

const TAB_DISPLAY: Record<string, string> = {
  Home: 'Home',
  Session: 'Session',
  Analytics: 'Stats',
  Profile: 'Profile',
};

function TabIcon({ label, focused }: TabIconProps) {
  return (
    <View style={styles.tabIcon}>
      <Text style={[styles.iconText, focused && styles.iconTextActive]}>
        {TAB_ICONS[label] ?? '●'}
      </Text>
      <Text
        style={[styles.tabLabel, focused && styles.tabLabelActive]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {TAB_DISPLAY[label] ?? label}
      </Text>
    </View>
  );
}

export default function MainNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tab.Screen
        name="Home"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Home" focused={focused} />,
        }}
      >
        {() => <Suspense fallback={<LazyLoader />}><HomeDashboardScreen /></Suspense>}
      </Tab.Screen>
      <Tab.Screen
        name="Session"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Session" focused={focused} />,
        }}
      >
        {() => <Suspense fallback={<LazyLoader />}><SessionNavigator /></Suspense>}
      </Tab.Screen>
      <Tab.Screen
        name="Analytics"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Analytics" focused={focused} />,
        }}
      >
        {() => <Suspense fallback={<LazyLoader />}><AnalyticsScreen /></Suspense>}
      </Tab.Screen>
      <Tab.Screen
        name="Profile"
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Profile" focused={focused} />,
        }}
      >
        {() => <Suspense fallback={<LazyLoader />}><ProfileScreen /></Suspense>}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.surface,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    height: 72,
    paddingBottom: 12,
    paddingTop: 8,
  },
  tabIcon: {
    alignItems: 'center',
    gap: 3,
    width: 64,
  },
  iconText: {
    fontSize: 16,
    color: Colors.textTertiary,
  },
  iconTextActive: {
    color: Colors.primary,
  },
  tabLabel: {
    fontSize: 10,
    color: Colors.textTertiary,
    fontWeight: Typography.fontWeights.medium,
    textAlign: 'center',
  },
  tabLabelActive: {
    color: Colors.primary,
    fontWeight: Typography.fontWeights.semibold,
  },
});
