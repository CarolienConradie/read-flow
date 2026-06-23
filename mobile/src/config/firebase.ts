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

// Track whether this is the first initialisation so we can guard both the
// app and auth instances against duplicate creation on hot-reload.
const isFirstInit = getApps().length === 0;
const app = isFirstInit ? initializeApp(firebaseConfig) : getApps()[0];

// initializeAuth must only be called once per app instance.
// On hot-reload getApps() is non-empty, so we fall back to getAuth().
const persistence = Platform.OS === 'web'
  ? browserLocalPersistence
  : getReactNativePersistence(AsyncStorage);

export const auth = isFirstInit
  ? initializeAuth(app, { persistence })
  : getAuth(app);

export const db = getFirestore(app);

export default app;
