# ReadFlow

Reading trainer that weights speed by comprehension — timed passages, comprehension checks, skim detection and spaced review.

[![CI](https://github.com/CarolienConradie/read-flow/actions/workflows/ci.yml/badge.svg)](https://github.com/CarolienConradie/read-flow/actions/workflows/ci.yml)
[![Deploy](https://github.com/CarolienConradie/read-flow/actions/workflows/deploy.yml/badge.svg)](https://github.com/CarolienConradie/read-flow/actions/workflows/deploy.yml)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

---

## Why I Built This

Reading comprehension is declining globally, yet most "speed reading" apps are snake oil — they measure how fast your eyes move without checking if you understood anything. **ReadFlow** is different: it measures both speed AND comprehension, then uses science-backed techniques to improve both.

---

## Architecture

```mermaid
graph TB
    subgraph "Mobile App (Expo / React Native)"
        UI[Screens + Components]
        STORE[Zustand Stores]
        CACHE[AsyncStorage Cache]
        AI[AI Service Layer]
    end

    subgraph "Cloud (Firebase)"
        AUTH[Firebase Auth]
        DB[(Firestore)]
        CF[Cloud Functions]
        HOST[Firebase Hosting]
    end

    subgraph "AI Layer"
        CLAUDE[Claude API<br/>@anthropic-ai/sdk]
    end

    UI --> STORE
    STORE --> CACHE
    STORE --> DB
    AI --> CF
    CF --> CLAUDE
    AUTH --> DB
    HOST --> WEB[Web PWA]

    style AI fill:#EBF1F8,stroke:#5B7FA6
    style CF fill:#EBF1F8,stroke:#5B7FA6
    style CLAUDE fill:#FEF3E2,stroke:#E8A030
```

### Data Flow

```
User reads passage → Timer captures WPM → Quiz measures comprehension
→ Result saved to AsyncStorage + Firestore
→ Questions enqueued in SM-2 spaced-repetition system
→ AI weekly review generates personalised insights
```

---

## Engineering Highlights

### 🏗 Architecture
- **Offline-first 3-tier caching** — Firestore → AsyncStorage → bundled content, with graceful degradation at every level
- **Simplified SM-2 spaced repetition** — SM-2's easiness factor and interval growth (start 2.5, floor 1.3), with a binary correct/incorrect grade rather than the 0–5 quality scale, a 3-day second interval rather than 6, and an ease ceiling of 2.8
- **Precomputed analytics** — an `onSessionWritten` trigger keeps one `stats/{userId}` rollup so the client never aggregates. The functions are not deployed, so that document does not exist today and the client derives stats itself: averages incrementally, and streaks from the sessions it holds (which caps an observable streak at the most recent page of sessions)
- **AI service layer** — Cloud Functions hold the Anthropic key server-side (never ships in the bundle), with JSON Schema structured output for guaranteed-valid responses

### 🔬 Science-Backed Scoring
- **Effective WPM** = raw WPM × comprehension (the honest metric that penalises skimming)
- **Reading telemetry** — scroll regressions, time-to-first-scroll capture reading quality beyond just speed
- **Session validity classification** — detects skimming vs genuine reading vs struggling

### 🧠 AI Features
- **AI passage generation** — user-configurable topic + difficulty, Claude-generated content
- **"Explain this to me"** — tap any quiz question for an AI explanation of the concept
- **Weekly AI review** — personalised reading summary with strengths, focus areas, and tips

All three call the Cloud Functions, which are written and built in CI but not deployed yet — see [Deploy Cloud Functions](#deploy-cloud-functions).

### 📱 Production Polish
- **EAS Build** — development, preview and production build profiles. No submission config: that needs an Apple Developer Program membership and Google Play registration, neither of which this project has
- **Dark mode** — system preference + manual override
- **Haptic feedback** — comprehensive throughout (selection, navigation, completion)
- **Daily goal + streak system** — streaks computed client-side from local calendar days, with motivational messages and milestone celebrations
- **CI/CD** — GitHub Actions with Firebase deploy (hosting + Firestore rules; Cloud Functions deploy separately — see [Deploy Cloud Functions](#deploy-cloud-functions)), preview deploys for PRs
- **ESLint 9 flat config** — TypeScript 5.7 strict mode throughout

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Expo SDK 54 · React Native 0.81 |
| **Language** | TypeScript 5.7 (strict) |
| **State** | Zustand 5 (6 stores) |
| **Auth & DB** | Firebase Auth + Firestore |
| **Navigation** | React Navigation 7 (Stack + Bottom Tabs) |
| **AI** | Claude (via Cloud Functions + @anthropic-ai/sdk) |
| **Offline** | AsyncStorage (3-tier caching) |
| **Charts** | react-native-svg |
| **CI/CD** | GitHub Actions (lint · typecheck · test+coverage · build · Firestore rules) across all 4 workspaces, Turborepo-cached + Firebase deploy |
| **Crash Reporting** | Sentry (wired in; no DSN set yet) |
| **Testing** | Jest + @testing-library/react-native (198 tests, 26 suites) · Firestore rules tests on the emulator (17) |

---

## Screens (12, plus a component gallery)

| Screen | What It Does |
|--------|-------------|
| **Splash** | Animated logo, restores Firebase auth session |
| **Onboarding** | 3-slide carousel (first launch) |
| **Login** | Email/password; Google Sign-In on iOS (Android needs `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`, not yet configured). Invite-only: there is no sign-up |
| **Forgot Password** | Firebase reset email flow |
| **Home Dashboard** | Daily goal ring, streak, AI weekly review (needs the functions), stats, recent sessions |
| **Session Setup** | Difficulty/category filters, AI passage generation (needs the functions) |
| **Reading** | Timed reader with font control, scroll telemetry, pause/resume |
| **Comprehension** | Multi-choice quiz with AI "Explain this" feature |
| **Results** | Animated grade circle, WPM/comprehension breakdown, coaching |
| **Analytics** | WPM trend, comprehension bar chart, consistency heatmap |
| **Profile** | Dark mode (system or manual), daily reminder setting, goal settings, stats — **the reminder cannot fire**: `expo-notifications` is not installed, and on the web PWA (the only deployed target) it has no scheduled-local-notification support regardless. The UI currently still reports a reminder as set |
| **Review Session** | SM-2 spaced repetition card review |

---

## Scoring System

```
Effective WPM  = WPM × (Comprehension / 100)
Adjusted Score = (0.4 × min(WPM / 350, 1) + 0.6 × Comprehension / 100) × 100
                 × difficulty (beginner 1.0 · intermediate 1.25 · advanced 1.5)

Grades (adjusted score): S ≥ 110 · A ≥ 85 · B ≥ 70 · C ≥ 55 · D ≥ 40 · F < 40

The composite maxes out at 100 before the difficulty multiplier, so the
ceiling is 150 (advanced, perfect) and S is only reachable above beginner:
a flawless beginner session scores 100, which is an A.

WPM Benchmarks: <150 Building | 150-238 Below Avg | 238-350 Average | 350-500 Fast | 500+ Speed Reader
```

---

## Getting Started

```bash
# Clone & install (npm workspaces — install from the root)
git clone https://github.com/CarolienConradie/read-flow.git
cd read-flow
npm install

# Configure Firebase
cd mobile
cp .env.example .env
# Fill in EXPO_PUBLIC_FIREBASE_* values from Firebase Console

# Run
npx expo start
```

### Deploy Cloud Functions

```bash
# Requires the Firebase Blaze plan. Set the secret first — the functions read it at deploy time.
firebase functions:secrets:set ANTHROPIC_API_KEY
cd functions
npm run build
npm run deploy
```

### Public demo

The app is invite-only. The public gets a separate demo build of the same code: no account, no Firebase and no Cloud Functions. It opens into a seeded reader with a month of session history, reads the bundled passages, keeps anything the visitor does in the browser only, and says plainly that the AI features are off.

```bash
cd mobile
npm run build:demo    # EXPO_PUBLIC_DEMO=1 → mobile/dist-demo
npm run deploy:demo   # build:demo, then deploy to the `demo` hosting target
```

`firebase.json` has two hosting targets: `app` (the invite-only app, deployed by CI from `main`) and `demo` (site `reading-flow-demo`, deployed by hand with the command above).

---

## Project Structure

```
read-flow/
├── mobile/                  # Expo React Native app (iOS, Android, web PWA)
│   └── src/
│       ├── components/      # UI components (common + charts)
│       ├── config/          # Firebase client setup
│       ├── constants/       # Theme, passages, WPM benchmarks
│       ├── contexts/        # ThemeContext (dark mode)
│       ├── navigation/      # Root → Auth/Main/Session navigators
│       ├── screens/         # 13 screens + a component gallery
│       ├── services/        # Passage + AI service layers
│       ├── store/           # 6 Zustand stores
│       ├── types/           # Shared TypeScript types
│       └── utils/           # Scoring, analytics, haptics, etc.
├── functions/               # Cloud Functions (Node.js 22)
│   └── src/index.ts         # generatePassage, explainQuestion, etc.
├── packages/shared/         # Domain types shared by mobile + functions
├── docs-site/               # Next.js + Nextra documentation site
├── scripts/                 # Content seeding
├── docs/
│   ├── adr/                 # Architecture Decision Records
│   │   ├── 0001-zustand-over-redux.md
│   │   ├── 0002-sm2-spaced-repetition.md
│   │   ├── 0003-offline-first-data-strategy.md
│   │   ├── 0004-firebase-over-self-hosted.md
│   │   └── 0005-typescript-monorepo-structure.md
│   └── BACKEND_SETUP.md     # Firebase deployment runbook
├── firestore.rules          # Security rules
├── firestore.indexes.json   # Composite indexes (deployed with the rules)
└── firestore-tests/         # Rules + index tests (node --test, emulator)
```

---

## ADRs (Architecture Decision Records)

Every major architectural decision is documented with context, options considered, rationale, and consequences:

- **[ADR-0001](docs/adr/0001-zustand-over-redux.md)** — Why Zustand over Redux Toolkit
- **[ADR-0002](docs/adr/0002-sm2-spaced-repetition.md)** — Why SM-2 for spaced repetition
- **[ADR-0003](docs/adr/0003-offline-first-data-strategy.md)** — Offline-first 3-tier caching strategy
- **[ADR-0004](docs/adr/0004-firebase-over-self-hosted.md)** — Firebase as backend platform
- **[ADR-0005](docs/adr/0005-typescript-monorepo-structure.md)** — TypeScript monorepo structure

---

## Tests

**198 tests, 26 suites** covering stores, utilities, services, hooks, components and
screens, plus **17 Firestore rules and index tests** against the local emulator.

Coverage is 35.8% of statements / 25.4% of branches across all of `src`
(`collectCoverageFrom` counts untested files, so the figure is not flattered by
excluding them). A `coverageThreshold` ratchet fails the build on regression.
Screens and charts are the thin areas.

```bash
# from the repo root — these run across every workspace
npm run lint
npm run typecheck
npm test
npm run test:rules      # Firestore rules; needs Java for the emulator

cd mobile
npm run test:coverage   # coverage report + threshold
```

---

## License

MIT — see [LICENSE](LICENSE).
