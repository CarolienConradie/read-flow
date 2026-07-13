jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
}));

import { usePreferencesStore } from '../preferencesStore';

beforeEach(() => {
  usePreferencesStore.setState({ hasSeenOnboarding: false, isHydrated: false });
});

describe('preferencesStore', () => {
  it('initializes with defaults', () => {
    const s = usePreferencesStore.getState();
    expect(s.hasSeenOnboarding).toBe(false);
    expect(s.isHydrated).toBe(false);
  });

  it('completeOnboarding sets hasSeenOnboarding to true', () => {
    usePreferencesStore.getState().completeOnboarding();
    expect(usePreferencesStore.getState().hasSeenOnboarding).toBe(true);
  });

  it('resetOnboarding sets hasSeenOnboarding to false', () => {
    usePreferencesStore.setState({ hasSeenOnboarding: true });
    usePreferencesStore.getState().resetOnboarding();
    expect(usePreferencesStore.getState().hasSeenOnboarding).toBe(false);
  });
});
