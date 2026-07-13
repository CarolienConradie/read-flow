import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from '../utils/logger';

const ONBOARDING_KEY = '@readflow_onboarding_complete';
const DARK_MODE_KEY = '@readflow_dark_mode';

type DarkModeSetting = 'system' | 'light' | 'dark';

interface PreferencesStore {
  hasSeenOnboarding: boolean;
  isHydrated: boolean;
  darkMode: DarkModeSetting;
  hydrate: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
  setDarkMode: (mode: DarkModeSetting) => Promise<void>;
}

export const usePreferencesStore = create<PreferencesStore>((set) => ({
  hasSeenOnboarding: false,
  isHydrated: false,
  darkMode: 'system',

  hydrate: async () => {
    try {
      const [onboarded, darkMode] = await Promise.all([
        AsyncStorage.getItem(ONBOARDING_KEY),
        AsyncStorage.getItem(DARK_MODE_KEY),
      ]);
      set({
        hasSeenOnboarding: onboarded === '1',
        darkMode: (darkMode as DarkModeSetting) ?? 'system',
        isHydrated: true,
      });
    } catch (err) {
      logger.warn('[preferences] hydrate failed', err);
      set({ isHydrated: true });
    }
  },

  completeOnboarding: async () => {
    set({ hasSeenOnboarding: true });
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, '1');
    } catch (err) {
      logger.warn('[preferences] persist onboarding failed', err);
    }
  },

  resetOnboarding: async () => {
    set({ hasSeenOnboarding: false });
    try {
      await AsyncStorage.removeItem(ONBOARDING_KEY);
    } catch (err) {
      logger.warn('[preferences] reset onboarding failed', err);
    }
  },

  setDarkMode: async (mode) => {
    set({ darkMode: mode });
    try {
      await AsyncStorage.setItem(DARK_MODE_KEY, mode);
    } catch (err) {
      logger.warn('[preferences] persist dark mode failed', err);
    }
  },
}));
