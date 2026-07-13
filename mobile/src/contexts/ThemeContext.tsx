import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { usePreferencesStore } from '../store';

const lightColors = {
  background: '#F5F3EF',
  surface: '#FFFFFF',
  surfaceSecondary: '#F0EDE8',
  border: '#E8E4DD',
  borderLight: '#F0EDE8',
  text: '#1A1714',
  textSecondary: '#6B6560',
  textTertiary: '#9C9590',
  textInverse: '#FFFFFF',
  primary: '#2D2926',
  primaryLight: '#4A4540',
  accent: '#5B7FA6',
  accentLight: '#EBF1F8',
  accentDark: '#3D6A94',
  success: '#4A7C59',
  successLight: '#EBF4EF',
  warning: '#B8860B',
  warningLight: '#FDF6DC',
  error: '#A63D2F',
  errorLight: '#FAEDEB',
  streak: '#E8A030',
  streakLight: '#FEF3E2',
  google: '#4285F4',
  difficulty: {
    beginner: '#16A34A',
    intermediate: '#D97706',
    advanced: '#DC2626',
  },
  overlay: 'rgba(26, 23, 20, 0.5)',
};

const darkColors = {
  background: '#121212',
  surface: '#1E1E1E',
  surfaceSecondary: '#2A2A2A',
  border: '#333333',
  borderLight: '#2A2A2A',
  text: '#E8E8E8',
  textSecondary: '#A0A0A0',
  textTertiary: '#707070',
  textInverse: '#1A1A1A',
  primary: '#E0E0E0',
  primaryLight: '#B0B0B0',
  accent: '#7BA3C9',
  accentLight: '#1E2D3D',
  accentDark: '#5B8DB0',
  success: '#5C9E6B',
  successLight: '#1E2D22',
  warning: '#D4A043',
  warningLight: '#3D2E10',
  error: '#C04D3C',
  errorLight: '#3D1A15',
  streak: '#E8A030',
  streakLight: '#3D2E10',
  google: '#4285F4',
  difficulty: {
    beginner: '#22C55E',
    intermediate: '#F59E0B',
    advanced: '#EF4444',
  },
  overlay: 'rgba(0, 0, 0, 0.6)',
};

type ThemeColors = typeof lightColors;

interface ThemeContextType {
  colors: ThemeColors;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType>({
  colors: lightColors,
  isDark: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const darkModeOverride = usePreferencesStore((s) => s.darkMode);
  const isDark = darkModeOverride === 'dark'
    || (darkModeOverride === 'system' && systemScheme === 'dark')
    || (darkModeOverride === 'system' && systemScheme !== 'light');
  const colors = useMemo(() => (isDark ? darkColors : lightColors), [isDark]);

  return (
    <ThemeContext.Provider value={{ colors, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
