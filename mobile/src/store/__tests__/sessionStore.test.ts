jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../services/passageService', () => ({
  loadPassages: jest.fn(() => Promise.resolve({ passages: [], questionsByPassage: {} })),
}));

import { useSessionStore } from '../sessionStore';

beforeEach(() => {
  useSessionStore.setState({
    passages: [],
    questionsByPassage: {},
    currentPassage: null,
    currentQuestions: [],
    recentPassageIds: [],
    sessionResult: null,
    isSessionActive: false,
    isPaused: false,
    startTime: null,
    pausedAt: null,
    pausedDuration: 0,
    filters: { difficulty: 'any', category: 'any' },
    autoSaveKey: null,
  });
});

describe('sessionStore', () => {
  it('initializes with default filters', () => {
    expect(useSessionStore.getState().filters).toEqual({ difficulty: 'any', category: 'any' });
  });

  it('setFilters updates filters', () => {
    useSessionStore.getState().setFilters({ difficulty: 'beginner' });
    expect(useSessionStore.getState().filters.difficulty).toBe('beginner');
  });

  it('startSession activates the session', () => {
    useSessionStore.getState().startSession();
    const s = useSessionStore.getState();
    expect(s.isSessionActive).toBe(true);
    expect(s.isPaused).toBe(false);
    expect(s.startTime).not.toBeNull();
  });

  it('pauseSession and resumeSession track pause duration', () => {
    useSessionStore.setState({ isSessionActive: true, isPaused: false, startTime: Date.now() - 10000, pausedDuration: 0 });
    useSessionStore.getState().pauseSession();
    expect(useSessionStore.getState().isPaused).toBe(true);
    useSessionStore.getState().resumeSession();
    expect(useSessionStore.getState().isPaused).toBe(false);
  });

  it('endSession returns elapsed seconds', () => {
    const startTime = Date.now() - 15000;
    useSessionStore.setState({ isSessionActive: true, startTime, pausedDuration: 0 });
    const elapsed = useSessionStore.getState().endSession();
    expect(elapsed).toBeGreaterThanOrEqual(14);
    expect(elapsed).toBeLessThanOrEqual(16);
  });

  it('endSession returns at least 1 second', () => {
    const startTime = Date.now();
    useSessionStore.setState({ isSessionActive: true, startTime, pausedDuration: 0 });
    expect(useSessionStore.getState().endSession()).toBe(1);
  });
});
