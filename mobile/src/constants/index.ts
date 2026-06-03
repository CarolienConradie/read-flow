export * from './theme';
export * from './passages';

export const API_BASE_URL = 'http://localhost:3001/api';

export const WPM_BENCHMARKS = {
  slow: 150,
  average: 238,
  fast: 350,
  speed_reader: 500,
};

export const COMPREHENSION_LABELS: Record<string, string> = {
  excellent: 'Excellent (90-100%)',
  good: 'Good (70-89%)',
  fair: 'Fair (50-69%)',
  needs_work: 'Keep Practising (below 50%)',
};

export const ONBOARDING_SLIDES = [
  {
    id: '1',
    title: 'Read Better, Remember More',
    subtitle: 'Build comprehension and retention through short, focused daily sessions',
    icon: '📖',
  },
  {
    id: '2',
    title: 'See Honest Progress',
    subtitle: 'Effective speed, comprehension, and streaks — measured truthfully',
    icon: '📈',
  },
  {
    id: '3',
    title: 'Stay Consistent',
    subtitle: 'Daily streaks keep you on track. Even 10 minutes a day compounds.',
    icon: '🔥',
  },
];
