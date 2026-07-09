import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from '../utils/logger';

const ONBOARDING_KEY = '@readflow_onboarding_complete';

interface PreferencesStore {
  hasSeenOnboarding: boolean;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
}

export const usePreferencesStore = create<PreferencesStore>((set) => ({
  hasSeenOnboarding: false,
  isHydrated: false,

  hydrate: async () => {
    try {
      const stored = await AsyncStorage.getItem(ONBOARDING_KEY);
      set({ hasSeenOnboarding: stored === '1', isHydrated: true });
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
}));
