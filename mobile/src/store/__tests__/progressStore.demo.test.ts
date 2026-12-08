// The demo account loads entirely from local seed data and returns early from
// loadProgress, before the Firestore tiers. That early return skipped stats
// derivation, so the demo profile rendered a full session list and chart
// beside "0 sessions" and an em-dash for every figure.

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../config/firebase', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(), doc: jest.fn(), setDoc: jest.fn(), getDocs: jest.fn(),
  query: jest.fn(), where: jest.fn(), orderBy: jest.fn(), limit: jest.fn(),
  Timestamp: { fromDate: (d: Date) => d },
}));
jest.mock('../../utils/logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

import { useProgressStore } from '../progressStore';
import { buildDemoSessions, DEMO_USER_ID } from '../../utils/demoSeed';

describe('demo account stats', () => {
  it('derives stats from seeded sessions instead of leaving them at zero', async () => {
    useProgressStore.setState({ sessions: buildDemoSessions(), stats: useProgressStore.getState().stats });

    await useProgressStore.getState().loadProgress(DEMO_USER_ID);

    const { stats, sessions } = useProgressStore.getState();
    expect(sessions.length).toBeGreaterThan(0);
    expect(stats.totalSessions).toBe(sessions.length);
    expect(stats.averageWpm).toBeGreaterThan(0);
    expect(stats.bestWpm).toBeGreaterThan(0);
    expect(stats.bestGrade).not.toBe('—');
  });
});
