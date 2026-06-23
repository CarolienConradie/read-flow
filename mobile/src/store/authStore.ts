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
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { AuthState, User } from '../types';

interface AuthStore extends AuthState {
  isSubmitting: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogleCredential: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  loadStoredAuth: () => Promise<void>;
  clearError: () => void;
}

function mapFirebaseUser(firebaseUser: any): User {
  return {
    id: firebaseUser.uid,
    email: firebaseUser.email ?? '',
    name: firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'Reader',
    createdAt: firebaseUser.metadata?.creationTime ?? new Date().toISOString(),
  };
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

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  isSubmitting: false,
  error: null,

  login: async (email, password) => {
    set({ isSubmitting: true, error: null });
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const user = mapFirebaseUser(cred.user);
      const token = await cred.user.getIdToken();
      set({ user, token, isAuthenticated: true, isSubmitting: false });
    } catch (err: any) {
      set({ error: friendlyError(err.code ?? '', err.message), isSubmitting: false });
    }
  },

  signup: async (name, email, password) => {
    set({ isSubmitting: true, error: null });
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name.trim() });
      const user = mapFirebaseUser({ ...cred.user, displayName: name.trim() });
      const token = await cred.user.getIdToken();
      set({ user, token, isAuthenticated: true, isSubmitting: false });
    } catch (err: any) {
      set({ error: friendlyError(err.code ?? '', err.message), isSubmitting: false });
    }
  },

  loginWithGoogleCredential: async (idToken) => {
    set({ isSubmitting: true, error: null });
    try {
      const googleCredential = GoogleAuthProvider.credential(idToken);
      const cred = await signInWithCredential(auth, googleCredential);
      const user = mapFirebaseUser(cred.user);
      const token = await cred.user.getIdToken();
      set({ user, token, isAuthenticated: true, isSubmitting: false });
    } catch (err: any) {
      set({ error: friendlyError(err.code ?? '', err.message), isSubmitting: false });
    }
  },

  logout: async () => {
    set({ isSubmitting: true });
    try {
      await signOut(auth);
    } finally {
      set({ user: null, token: null, isAuthenticated: false, isSubmitting: false });
    }
  },

  forgotPassword: async (email) => {
    set({ isSubmitting: true, error: null });
    try {
      await sendPasswordResetEmail(auth, email);
      set({ isSubmitting: false });
    } catch (err: any) {
      set({ error: friendlyError(err.code ?? '', err.message), isSubmitting: false });
    }
  },

  // Called once on app start — onAuthStateChanged handles the rest
  loadStoredAuth: () => {
    return new Promise<void>((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        unsubscribe(); // only need the first emission
        if (firebaseUser) {
          const user = mapFirebaseUser(firebaseUser);
          const token = await firebaseUser.getIdToken();
          set({ user, token, isAuthenticated: true, isLoading: false });
        } else {
          set({ isLoading: false });
        }
        resolve();
      });
    });
  },

  clearError: () => set({ error: null }),
}));
