import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { MainTabParamList } from '../types';
import { Colors, Typography, Spacing } from '../constants/theme';
import HomeDashboardScreen from '../screens/HomeDashboardScreen';
import ProfileScreen from '../screens/ProfileScreen';
import SessionNavigator from './SessionNavigator';
import AnalyticsScreen from '../screens/AnalyticsScreen';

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
        component={HomeDashboardScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Home" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Session"
        component={SessionNavigator}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Session" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Analytics" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabIcon label="Profile" focused={focused} />,
        }}
      />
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
