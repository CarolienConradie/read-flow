import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './src/navigation/RootNavigator';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { useAuthStore, usePreferencesStore } from './src/store';
import { initSentry } from './src/config/sentry';

initSentry();

export default function App() {
  const loadStoredAuth = useAuthStore((s) => s.loadStoredAuth);
  const hydratePreferences = usePreferencesStore((s) => s.hydrate);

  useEffect(() => {
    hydratePreferences();
    loadStoredAuth();
  }, [hydratePreferences, loadStoredAuth]);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar style="dark" backgroundColor="transparent" translucent />
        <RootNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
