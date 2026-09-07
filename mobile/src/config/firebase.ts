import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─────────────────────────────────────────────────────────────────────────────
// Config is loaded from .env (EXPO_PUBLIC_ prefix makes vars available at
// build time). Copy .env.example → .env and fill in your values.
//
// Firestore security rules:
//
//   rules_version = '2';
//   service cloud.firestore {
//     match /databases/{database}/documents {
//       match /sessions/{sessionId} {
//         allow read, write: if request.auth != null
//                            && request.auth.uid == resource.data.userId;
//         allow create: if request.auth != null
//                       && request.auth.uid == request.resource.data.userId;
//       }
//     }
//   }
// ─────────────────────────────────────────────────────────────────────────────

const firebaseConfig = {
  apiKey:            process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain:        process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId:         process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

/**
 * Whether a real config reached the bundle.
 *
 * `EXPO_PUBLIC_*` vars are inlined at build time, so a deploy that runs
 * without them ships empty strings rather than failing the build. That used
 * to take the whole app down: `initializeAuth` throws `auth/invalid-api-key`
 * at module load, before React mounts, and the site served a blank page with
 * one console error. Everything that does not need Firebase — the demo path
 * included — was collateral damage.
 *
 * So the config is checked rather than assumed. Unconfigured, the app still
 * boots and the demo still works; only the paths that genuinely need Firebase
 * report that they are unavailable.
 */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);

// Track whether this is the first initialisation so we can guard both the
// app and auth instances against duplicate creation on hot-reload.
const isFirstInit = getApps().length === 0;
const app = isFirstInit ? initializeApp(firebaseConfig) : getApps()[0];

// initializeAuth must only be called once per app instance.
// On hot-reload getApps() is non-empty, so we fall back to getAuth().
const persistence = Platform.OS === 'web'
  ? browserLocalPersistence
  : getReactNativePersistence(AsyncStorage);

/**
 * Null when unconfigured. Callers must check `isFirebaseConfigured` first —
 * the type stays non-null so the guard lives at the call site rather than
 * spreading optional chaining through every store.
 */
export const auth = (
  isFirebaseConfigured
    ? isFirstInit
      ? initializeAuth(app, { persistence })
      : getAuth(app)
    : null
) as ReturnType<typeof getAuth>;

export const db = getFirestore(app);

export default app;
