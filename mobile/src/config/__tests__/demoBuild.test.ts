import type { SessionResult } from '../../types';

/**
 * The public demo build (EXPO_PUBLIC_DEMO=1) and the invite-only app are the
 * same code, split by one flag read when the bundle is built. These tests load
 * the app's modules fresh under each value of the flag, with every Firebase
 * entry point replaced by a spy, and check what each build actually does.
 */

jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(() => ({ name: '[DEFAULT]' })),
  getApps: jest.fn(() => []),
}));
jest.mock('firebase/auth', () => ({
  initializeAuth: jest.fn(() => ({})),
  getAuth: jest.fn(() => ({})),
  getReactNativePersistence: jest.fn(),
  browserLocalPersistence: {},
  // Like the real one: the first emission arrives after the unsubscribe is returned.
  onAuthStateChanged: jest.fn((_auth: unknown, cb: (u: null) => void) => {
    Promise.resolve().then(() => cb(null));
    return () => {};
  }),
  signInWithEmailAndPassword: jest.fn(),
  signInWithCredential: jest.fn(),
  signOut: jest.fn(async () => {}),
  sendPasswordResetEmail: jest.fn(),
  GoogleAuthProvider: { credential: jest.fn() },
}));
jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  collection: jest.fn(),
  doc: jest.fn(),
  setDoc: jest.fn(async () => {}),
  getDoc: jest.fn(async () => ({ exists: () => false })),
  getDocs: jest.fn(async () => ({ empty: true, docs: [] })),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  Timestamp: class Timestamp {
    static fromDate: jest.Mock = jest.fn((d: Date) => d);
  },
}));
jest.mock('firebase/functions', () => ({
  getFunctions: jest.fn(() => ({})),
  httpsCallable: jest.fn(() => jest.fn(async () => ({ data: {} }))),
}));

// A real in-memory AsyncStorage, so the demo seed written by the auth store is
// what the progress store reads back.
jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    __store: store,
    getItem: jest.fn(async (k: string) => store.get(k) ?? null),
    setItem: jest.fn(async (k: string, v: string) => void store.set(k, v)),
    removeItem: jest.fn(async (k: string) => void store.delete(k)),
  };
});

type Mod = Record<string, unknown>;

/** Load the app's modules from scratch with EXPO_PUBLIC_DEMO set (or not). */
function load(demo: boolean) {
  if (demo) process.env.EXPO_PUBLIC_DEMO = '1';
  else delete process.env.EXPO_PUBLIC_DEMO;

  jest.resetModules();
  return {
    appMode: require('../appMode') as typeof import('../appMode'),
    firebase: require('../firebase') as typeof import('../firebase'),
    authStore: require('../../store/authStore') as typeof import('../../store/authStore'),
    progress: require('../../store/progressStore') as typeof import('../../store/progressStore'),
    passages: require('../../services/passageService') as typeof import('../../services/passageService'),
    ai: require('../../services/aiService') as typeof import('../../services/aiService'),
    demoSeed: require('../../utils/demoSeed') as typeof import('../../utils/demoSeed'),
    adaptive: require('../../utils/adaptiveDifficulty') as typeof import('../../utils/adaptiveDifficulty'),
    firebaseModules: [
      require('firebase/app'),
      require('firebase/auth'),
      require('firebase/firestore'),
      require('firebase/functions'),
    ] as Mod[],
  };
}

/** Every Firebase function that was called, by name. Empty means untouched. */
function firebaseCalls(mods: Mod[]): string[] {
  const called: string[] = [];
  for (const mod of mods) {
    for (const [name, value] of Object.entries(mod)) {
      if (jest.isMockFunction(value) && value.mock.calls.length > 0) called.push(name);
    }
    const google = mod.GoogleAuthProvider as { credential?: jest.Mock } | undefined;
    if (google?.credential?.mock.calls.length) called.push('GoogleAuthProvider.credential');
    const ts = mod.Timestamp as { fromDate?: jest.Mock } | undefined;
    if (ts?.fromDate?.mock.calls.length) called.push('Timestamp.fromDate');
  }
  return called;
}

const result: SessionResult = {
  wpm: 300,
  comprehensionScore: 80,
  timeTaken: 120,
  difficultyLevel: 'intermediate',
  adjustedScore: 70,
  grade: 'B',
  effectiveWpm: 240,
  validity: 'valid',
  regressions: 1,
  timeToFirstScrollMs: 900,
} as SessionResult;

const savedEnv = { ...process.env };
beforeEach(() => {
  jest.clearAllMocks();
  process.env.EXPO_PUBLIC_FIREBASE_API_KEY = 'test-key';
  process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID = 'test-project';
  process.env.EXPO_PUBLIC_FIREBASE_APP_ID = 'test-app';
});
afterAll(() => {
  process.env = savedEnv;
});

describe('demo build (EXPO_PUBLIC_DEMO=1)', () => {
  it('creates no Firebase app, auth, Firestore or Functions client at load', () => {
    const m = load(true);
    expect(m.appMode.IS_DEMO_BUILD).toBe(true);
    expect(m.firebase.isFirebaseConfigured).toBe(false);
    expect(m.firebase.default).toBeNull();
    expect(firebaseCalls(m.firebaseModules)).toEqual([]);
  });

  it('opens straight into the seeded demo reader with history to chart', async () => {
    const m = load(true);
    await m.authStore.useAuthStore.getState().loadStoredAuth();

    const auth = m.authStore.useAuthStore.getState();
    expect(auth.isLoading).toBe(false);
    expect(auth.isAuthenticated).toBe(true);
    expect(auth.isDemo).toBe(true);
    expect(auth.user?.id).toBe(m.demoSeed.DEMO_USER_ID);

    await m.progress.useProgressStore.getState().loadProgress(m.demoSeed.DEMO_USER_ID);
    const { sessions, stats } = m.progress.useProgressStore.getState();

    // Enough history for the WPM and comprehension charts...
    expect(sessions.length).toBeGreaterThanOrEqual(20);
    expect(new Set(sessions.map((s) => s.wpm)).size).toBeGreaterThan(5);
    expect(new Set(sessions.map((s) => s.comprehensionScore)).size).toBeGreaterThan(5);
    // ...for the stat cards (not zeros beside a full chart)...
    expect(stats.totalSessions).toBe(sessions.length);
    expect(stats.averageWpm).toBeGreaterThan(0);
    expect(stats.averageComprehension).toBeGreaterThan(0);
    expect(stats.bestWpm).toBeGreaterThan(0);
    expect(stats.bestGrade).not.toBe('—');
    expect(stats.streak).toBeGreaterThan(0);
    // ...and for adaptive difficulty, which needs at least three sessions.
    expect(m.adaptive.recommendDifficulty(sessions)).not.toBeNull();

    expect(firebaseCalls(m.firebaseModules)).toEqual([]);
  });

  it('keeps a finished session in memory and AsyncStorage only', async () => {
    const m = load(true);
    await m.authStore.useAuthStore.getState().loadStoredAuth();
    const progress = m.progress.useProgressStore;
    await progress.getState().loadProgress(m.demoSeed.DEMO_USER_ID);
    const before = progress.getState().sessions.length;

    await progress.getState().saveSession(result, 'p1', m.demoSeed.DEMO_USER_ID);

    expect(progress.getState().sessions).toHaveLength(before + 1);
    expect(progress.getState().stats.totalSessions).toBe(before + 1);
    const storage = require('@react-native-async-storage/async-storage').__store as Map<string, string>;
    const cached = JSON.parse(storage.get(`@readflow_sessions_${m.demoSeed.DEMO_USER_ID}`) ?? '[]');
    expect(cached).toHaveLength(before + 1);
    expect(firebaseCalls(m.firebaseModules)).toEqual([]);
  });

  it('reads passages from the bundled set, not Firestore', async () => {
    const m = load(true);
    const library = await m.passages.loadPassages();
    expect(library).toEqual(m.passages.getBundledLibrary());
    expect(library.passages.length).toBeGreaterThan(0);
    expect(firebaseCalls(m.firebaseModules)).toEqual([]);
  });

  it('turns the AI features off and says so, without calling Functions', async () => {
    const m = load(true);
    expect(m.ai.AI_FEATURES_ENABLED).toBe(false);
    await expect(m.ai.generateWeeklyReview()).rejects.toThrow(m.appMode.AI_OFF_IN_DEMO_MESSAGE);
    await expect(m.ai.generatePassage('beginner', 'tides')).rejects.toThrow(/off in the demo/);
    await expect(
      m.ai.explainQuestion({ title: 't', text: 'x' }, { question: 'q', options: ['a'], correctAnswer: 0 }, 0),
    ).rejects.toThrow(/off in the demo/);
    expect(firebaseCalls(m.firebaseModules)).toEqual([]);
  });

  it('"sign out" starts the demo over instead of leaving for a sign-in screen', async () => {
    const m = load(true);
    const auth = m.authStore.useAuthStore;
    await auth.getState().loadStoredAuth();
    const progress = m.progress.useProgressStore;
    await progress.getState().loadProgress(m.demoSeed.DEMO_USER_ID);
    await progress.getState().saveSession(result, 'p1', m.demoSeed.DEMO_USER_ID);
    const withVisitorSession = progress.getState().sessions.length;

    await auth.getState().logout();
    await progress.getState().loadProgress(m.demoSeed.DEMO_USER_ID);

    expect(auth.getState().isAuthenticated).toBe(true);
    expect(auth.getState().isDemo).toBe(true);
    expect(progress.getState().sessions).toHaveLength(m.demoSeed.buildDemoSessions().length);
    expect(progress.getState().sessions.length).toBeLessThan(withVisitorSession);
    expect(firebaseCalls(m.firebaseModules)).toEqual([]);
  });

  it('cannot sign in or reset a password', async () => {
    const m = load(true);
    const auth = m.authStore.useAuthStore;
    await auth.getState().login('someone@example.com', 'irrelevant');
    expect(auth.getState().error).toMatch(/unavailable/i);
    await auth.getState().forgotPassword('someone@example.com');
    expect(auth.getState().error).toMatch(/unavailable/i);
    await auth.getState().loginWithGoogleCredential('token');
    expect(firebaseCalls(m.firebaseModules)).toEqual([]);
  });
});

describe('app build (flag off)', () => {
  it('still initialises Firebase and restores the session through Auth', async () => {
    const m = load(false);
    expect(m.appMode.IS_DEMO_BUILD).toBe(false);
    expect(m.firebase.isFirebaseConfigured).toBe(true);
    const calls = firebaseCalls(m.firebaseModules);
    expect(calls).toEqual(expect.arrayContaining(['initializeApp', 'initializeAuth', 'getFirestore']));

    await m.authStore.useAuthStore.getState().loadStoredAuth();
    expect(firebaseCalls(m.firebaseModules)).toContain('onAuthStateChanged');
    expect(m.authStore.useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('keeps the AI features on', () => {
    const m = load(false);
    expect(m.ai.AI_FEATURES_ENABLED).toBe(true);
  });

  it('has no sign-up action', () => {
    const m = load(false);
    expect('signup' in m.authStore.useAuthStore.getState()).toBe(false);
  });
});
