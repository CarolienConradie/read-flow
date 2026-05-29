import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SessionStackParamList } from '../types';
import SessionSetupScreen from '../screens/SessionSetupScreen';
import ReadingScreen from '../screens/ReadingScreen';
import ComprehensionScreen from '../screens/ComprehensionScreen';
import ResultsScreen from '../screens/ResultsScreen';

const Stack = createNativeStackNavigator<SessionStackParamList>();

export default function SessionNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', animationDuration: 260 }}>
      <Stack.Screen name="SessionSetup" component={SessionSetupScreen} />
      <Stack.Screen name="Reading" component={ReadingScreen} options={{ animation: 'fade', animationDuration: 350 }} />
      <Stack.Screen name="Comprehension" component={ComprehensionScreen} options={{ animation: 'slide_from_bottom', animationDuration: 300 }} />
      <Stack.Screen name="Results" component={ResultsScreen} options={{ animation: 'slide_from_bottom', animationDuration: 350 }} />
    </Stack.Navigator>
  );
}
