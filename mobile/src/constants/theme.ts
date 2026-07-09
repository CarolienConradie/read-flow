export const Colors = {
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
  } as const,

  overlay: 'rgba(26, 23, 20, 0.5)',
};

export const Typography = {
  fontSizes: {
    xs: 11,
    sm: 13,
    base: 15,
    md: 17,
    lg: 20,
    xl: 24,
    '2xl': 30,
    '3xl': 38,
    '4xl': 48,
  },
  fontWeights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
    reading: 1.9,
  },
  letterSpacing: {
    tight: -0.5,
    normal: 0,
    wide: 0.5,
    wider: 1,
    widest: 2,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
};

export const Radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 999,
};

export const Shadows = {
  sm: {
    shadowColor: '#1A1714',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#1A1714',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  lg: {
    shadowColor: '#1A1714',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
};
