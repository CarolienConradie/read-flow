import { create } from 'zustand';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithCredential,
  type User as FirebaseUser,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from '../utils/logger';
import { auth, isFirebaseConfigured } from '../config/firebase';
import { AuthState, User } from '../types';
import { DEMO_EMAIL, DEMO_USER_ID, buildDemoSessions } from '../utils/demoSeed';

const DEMO_SESSION_KEY = '@readflow_demo_session';

interface AuthStore extends AuthState {
  isSubmitting: boolean;
  isDemo: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogleCredential: (idToken: string) => Promise<void>;
  loginAsDemo: () => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  loadStoredAuth: () => Promise<void>;
  clearError: () => void;
}

function mapFirebaseUser(firebaseUser: Pick<FirebaseUser, 'uid' | 'email' | 'displayName' | 'metadata'>): User {
  return {
    id: firebaseUser.uid,
    email: firebaseUser.email ?? '',
    name: firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'Reader',
    createdAt: firebaseUser.metadata?.creationTime ?? new Date().toISOString(),
  };
}

function isFirebaseError(err: unknown): err is { code: string; message?: string } {
  return typeof err === 'object' && err !== null && 'code' in err;
}

function toFriendly(err: unknown, scope: string): string {
  if (isFirebaseError(err)) {
    logger.warn(`[auth:${scope}]`, err.code, err.message);
    return friendlyError(err.code ?? '', err.message);
  }
  logger.error(`[auth:${scope}]`, err);
  return 'Something went wrong. Please try again.';
}

function friendlyError(code: string, message?: string): string {
  switch (code) {
    case 'auth/user-not-found':
    case 'auth/invalid-credential':
      return 'No account found with those credentials.';
    case 'auth/wrong-password':
      return 'Incorrect password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Try again later.';
    case 'auth/network-request-failed':
      return 'No internet connection. Check your network and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not enabled. Enable it in Firebase Console → Authentication → Sign-in method.';
    default:
      return message || `Something went wrong (${code || 'unknown'}). Please try again.`;
  }
}

const DEMO_USER: User = {
  id: DEMO_USER_ID,
  email: DEMO_EMAIL,
  name: 'Demo Reader',
  createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
};

async function seedDemoData() {
  // Seed progressStore's AsyncStorage cache so the demo user immediately has
  // realistic session history to render on Home / Analytics.
  const sessions = buildDemoSessions();
  try {
    await AsyncStorage.setItem(`@readflow_sessions_${DEMO_USER_ID}`, JSON.stringify(sessions));
  } catch (err) {
    logger.warn('[auth:demo] seed write failed', err);
  }
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  isSubmitting: false,
  isDemo: false,
  error: null,

  login: async (email, password) => {
    if (!isFirebaseConfigured) {
      set({ error: 'Sign-in is unavailable in this build. Try the demo instead.', isSubmitting: false });
      return;
    }
    set({ isSubmitting: true, error: null });
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const user = mapFirebaseUser(cred.user);
      set({ user, isAuthenticated: true, isSubmitting: false });
    } catch (err) {
      set({ error: toFriendly(err, 'auth'), isSubmitting: false });
    }
  },

  signup: async (name, email, password) => {
    if (!isFirebaseConfigured) {
      set({ error: 'Sign-in is unavailable in this build. Try the demo instead.', isSubmitting: false });
      return;
    }
    set({ isSubmitting: true, error: null });
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name.trim() });
      const user = mapFirebaseUser({ ...cred.user, displayName: name.trim() });
      set({ user, isAuthenticated: true, isSubmitting: false });
    } catch (err) {
      set({ error: toFriendly(err, 'auth'), isSubmitting: false });
    }
  },

  loginWithGoogleCredential: async (idToken) => {
    if (!isFirebaseConfigured) {
      set({ error: 'Sign-in is unavailable in this build. Try the demo instead.', isSubmitting: false });
      return;
    }
    set({ isSubmitting: true, error: null });
    try {
      const googleCredential = GoogleAuthProvider.credential(idToken);
      const cred = await signInWithCredential(auth, googleCredential);
      const user = mapFirebaseUser(cred.user);
      set({ user, isAuthenticated: true, isSubmitting: false });
    } catch (err) {
      set({ error: toFriendly(err, 'auth'), isSubmitting: false });
    }
  },

  loginAsDemo: async () => {
    set({ isSubmitting: true, error: null });
    try {
      await seedDemoData();
      await AsyncStorage.setItem(DEMO_SESSION_KEY, '1');
      set({ user: DEMO_USER, isAuthenticated: true, isDemo: true, isSubmitting: false });
    } catch (err) {
      logger.error('[auth:demo] failed', err);
      set({ error: 'Could not start demo. Please try again.', isSubmitting: false });
    }
  },

  logout: async () => {
    set({ isSubmitting: true });
    try {
      const wasDemo = useAuthStore.getState().isDemo;
      if (wasDemo) {
        await AsyncStorage.removeItem(DEMO_SESSION_KEY);
      } else {
        await signOut(auth);
      }
    } finally {
      set({ user: null, isAuthenticated: false, isDemo: false, isSubmitting: false });
    }
  },

  forgotPassword: async (email) => {
    set({ isSubmitting: true, error: null });
    try {
      await sendPasswordResetEmail(auth, email);
      set({ isSubmitting: false });
    } catch (err) {
      set({ error: toFriendly(err, 'auth'), isSubmitting: false });
    }
  },

  // Called once on app start — onAuthStateChanged handles the rest
  loadStoredAuth: async () => {
    // Restore demo session if the user last used the demo path.
    try {
      const isDemo = await AsyncStorage.getItem(DEMO_SESSION_KEY);
      if (isDemo === '1') {
        await seedDemoData();
        set({ user: DEMO_USER, isAuthenticated: true, isDemo: true, isLoading: false });
        return;
      }
    } catch (err) {
      logger.warn('[auth] demo restore check failed', err);
    }

    // No config means no session to restore — let the app finish booting so
    // the login screen (and the demo button on it) still render.
    if (!isFirebaseConfigured) {
      set({ isLoading: false });
      return;
    }

    return new Promise<void>((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        unsubscribe(); // only need the first emission
        if (firebaseUser) {
          const user = mapFirebaseUser(firebaseUser);
          set({ user, isAuthenticated: true, isLoading: false });
        } else {
          set({ isLoading: false });
        }
        resolve();
      });
    });
  },

  clearError: () => set({ error: null }),
}));
