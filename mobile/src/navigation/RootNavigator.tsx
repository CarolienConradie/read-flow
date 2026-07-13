import React, { lazy, Suspense } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useAuthStore, usePreferencesStore } from '../store';
import SplashScreen from '../screens/SplashScreen';

const OnboardingScreen = lazy(() => import('../screens/OnboardingScreen'));
const AuthNavigator = lazy(() => import('./AuthNavigator'));
const MainNavigator = lazy(() => import('./MainNavigator'));

const Stack = createNativeStackNavigator<RootStackParamList>();

function LazyFallback() {
  return (
    <View style={{ flex: 1, backgroundColor: '#F5F3EF', alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator size="small" color="#5B7FA6" />
    </View>
  );
}

export default function RootNavigator() {
  const { isAuthenticated, isLoading } = useAuthStore();
  const { hasSeenOnboarding, isHydrated } = usePreferencesStore();

  const showSplash = isLoading || !isHydrated;

  return (
    <NavigationContainer>
      <Suspense fallback={<LazyFallback />}>
        <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade_from_bottom', animationDuration: 280 }}>
          {showSplash ? (
            <Stack.Screen name="Splash" component={SplashScreen} />
          ) : !isAuthenticated ? (
            <>
              {!hasSeenOnboarding && (
                <Stack.Screen name="Onboarding" component={OnboardingScreen} />
              )}
              <Stack.Screen name="Auth" component={AuthNavigator} />
            </>
          ) : (
            <Stack.Screen name="Main" component={MainNavigator} />
          )}
        </Stack.Navigator>
      </Suspense>
    </NavigationContainer>
  );
}
