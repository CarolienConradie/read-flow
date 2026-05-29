# Reading Flow

A calm but powerful reading trainer. Improve your reading speed (WPM), comprehension, and retention through timed passages, comprehension quizzes, adaptive difficulty, and progress analytics.

---

## Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK 54 (managed workflow) · React Native 0.81.5 |
| Language | TypeScript |
| Auth & DB | Firebase Auth + Firestore (cross-device sync) |
| State | Zustand |
| Navigation | React Navigation v7 (Stack + Bottom Tabs) |
| Forms | react-hook-form + zod |
| Charts | react-native-svg |
| Offline | AsyncStorage (session cache + goal tracking) |
| Animations | React Native Animated API |
| Haptics | expo-haptics |

---

## Getting Started

### 1. Clone & install

```bash
git clone <your-repo-url>
cd readflow-app/mobile
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Open `.env` and fill in your values:

```env
# Firebase — find in Firebase Console → Project Settings → Your apps
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...

# Google Sign-In — Firebase Console → Authentication → Sign-in method → Google → Web SDK configuration
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...
```

### 3. Firebase setup

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com)
2. Add a **Web app** to get your config values
3. Enable **Email/Password** and **Google** sign-in under Authentication → Sign-in method
4. Create a **Firestore Database** and deploy these security rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /sessions/{sessionId} {
      allow read, write: if request.auth != null
                         && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null
                    && request.auth.uid == request.resource.data.userId;
    }
  }
}
```

### 4. Run

```bash
npx expo start
```

Scan the QR code with **Expo Go** on your phone, or press `i` / `a` for iOS/Android simulator.

---

## Screens

| Screen | Description |
|---|---|
| Splash | Animated logo sequence, restores Firebase auth session |
| Onboarding | 3-slide animated carousel (first launch only) |
| Login | Email/password + Google Sign-In, forgot password link |
| Signup | Email/password + Google Sign-In |
| Forgot Password | Sends Firebase reset email, success confirmation state |
| Home Dashboard | Greeting, daily goal ring, streak, motivational CTA, adaptive difficulty recommendation, stats, recent sessions |
| Session Setup | Difficulty + category filters, adaptive recommendation banner |
| Reading | Timed full-text reader, adjustable font size (4 levels), scroll progress, auto-save |
| Comprehension | Multi-choice questions with instant feedback |
| Results | Animated grade circle, WPM + comprehension breakdown, coaching message, saves to Firestore |
| Analytics | WPM trend line, comprehension bar chart, consistency heatmap, time-of-day chart, insights |
| Profile | Daily goal stepper, reminder toggle + time picker, stats summary, logout |

---

## Features

- **Adaptive difficulty** — recommends next difficulty level based on last 7 sessions (WPM consistency + comprehension threshold)
- **Daily goal system** — set a target of 1–5 sessions/day, circular progress ring on the dashboard
- **Streak tracking** — consecutive days with at least one session
- **Motivational messages** — context-aware (streak milestones, goal completion, improving trend, comprehension warnings, returning user)
- **Cross-device sync** — sessions written to Firestore, loaded on login from any device
- **Offline-first** — AsyncStorage cache means the app works without a connection; Firestore syncs when back online
- **Font size control** — 4 sizes in the reading screen, persists during session
- **Haptic feedback** — selection, navigation, and session-completion events

---

## Scoring

```
WPM = word_count ÷ (time_taken_seconds ÷ 60)
Comprehension = (correct_answers ÷ total_questions) × 100
Adjusted score = composite of WPM percentile × comprehension × difficulty multiplier
```

| Grade | Adjusted Score |
|---|---|
| S | 90–100 |
| A | 80–89 |
| B | 65–79 |
| C | 50–64 |
| D | 35–49 |
| F | < 35 |

WPM benchmarks:

| Range | Level |
|---|---|
| < 150 | Building speed |
| 150–238 | Below average |
| 238–350 | Average reader |
| 350–500 | Fast reader |
| 500+ | Speed reader |

---

## Project Structure

```
mobile/
├── src/
│   ├── components/
│   │   ├── charts/          # WpmLineChart, ComprehensionBarChart, ConsistencyHeatmap
│   │   └── common/          # Button, Input, DailyGoalRing, SkeletonLoader
│   ├── config/
│   │   └── firebase.ts      # Firebase app + auth + Firestore init
│   ├── constants/
│   │   └── theme.ts         # Colors, Typography, Spacing, Radii
│   ├── navigation/          # Root, Auth, Main (tabs), Session navigators
│   ├── screens/             # All screens
│   ├── store/               # authStore, sessionStore, progressStore, goalStore
│   ├── types/               # Shared TypeScript types
│   └── utils/               # adaptiveDifficulty, motivationalMessages, notifications
├── .env                     # Secret config — gitignored
├── .env.example             # Template for contributors
└── app.json                 # Expo config
```
