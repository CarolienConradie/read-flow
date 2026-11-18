import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './src/navigation/RootNavigator';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { useAuthStore, usePreferencesStore } from './src/store';
import { initSentry } from './src/config/sentry';
import { IS_DEMO_BUILD } from './src/config/appMode';
import DemoBanner from './src/components/DemoBanner';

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
        {IS_DEMO_BUILD && <DemoBanner />}
        <RootNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
