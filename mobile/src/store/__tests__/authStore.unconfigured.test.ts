/**
 * A deploy that builds without the `EXPO_PUBLIC_FIREBASE_*` vars ships empty
 * strings rather than failing, and `initializeAuth` then throws at module
 * load — which once took the whole web build down to a blank page. These
 * cover the degraded path: the app still boots, the demo still works, and the
 * paths that genuinely need Firebase say so.
 */
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
}));

// The SDK ships ESM that jest will not parse; these are never called on the
// unconfigured path anyway — reaching one would itself be the bug.
jest.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  updateProfile: jest.fn(),
  onAuthStateChanged: jest.fn(),
  GoogleAuthProvider: { credential: jest.fn() },
  signInWithCredential: jest.fn(),
}));

jest.mock('../../config/firebase', () => ({
  isFirebaseConfigured: false,
  auth: null,
  db: {},
}));

jest.mock('../../utils/demoSeed', () => ({
  DEMO_EMAIL: 'demo@example.com',
  DEMO_USER_ID: 'demo-user',
  buildDemoSessions: jest.fn(() => []),
}));

import { useAuthStore } from '../authStore';

const initial = useAuthStore.getState();
beforeEach(() => useAuthStore.setState(initial, true));

describe('auth store without a Firebase config', () => {
  it('finishes loading instead of waiting on an auth state that never arrives', async () => {
    expect(useAuthStore.getState().isLoading).toBe(true);
    await useAuthStore.getState().loadStoredAuth();
    expect(useAuthStore.getState().isLoading).toBe(false);
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('reports sign-in as unavailable rather than throwing on a null auth', async () => {
    await useAuthStore.getState().login('someone@example.com', 'irrelevant');
    const { error, isSubmitting, isAuthenticated } = useAuthStore.getState();
    expect(error).toMatch(/unavailable/i);
    expect(isSubmitting).toBe(false);
    expect(isAuthenticated).toBe(false);
  });

  it('reports sign-up as unavailable too', async () => {
    await useAuthStore.getState().signup('Someone', 'someone@example.com', 'irrelevant');
    expect(useAuthStore.getState().error).toMatch(/unavailable/i);
    expect(useAuthStore.getState().isSubmitting).toBe(false);
  });

  it('still lets the demo through — it never touches Firebase', async () => {
    await useAuthStore.getState().loginAsDemo();
    const { isAuthenticated, isDemo, error } = useAuthStore.getState();
    expect(isAuthenticated).toBe(true);
    expect(isDemo).toBe(true);
    expect(error).toBeNull();
  });
});
