# ReadFlow — AI-Powered Reading Trainer

[![License](https://img.shields.io/badge/license-All_rights_reserved-orange.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Expo](https://img.shields.io/badge/Expo-54-000020?logo=expo)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React_Native-0.81-61DAFB?logo=react)](https://reactnative.dev)
[![Firebase](https://img.shields.io/badge/Firebase-FFCA28?logo=firebase)](https://firebase.google.com)
[![Zustand](https://img.shields.io/badge/Zustand-5-4B32C3)](https://github.com/pmndrs/zustand)
[![CI](https://github.com/CarolienConradie/read-flow/actions/workflows/ci.yml/badge.svg)](https://github.com/CarolienConradie/read-flow/actions/workflows/ci.yml)
[![Deploy](https://github.com/CarolienConradie/read-flow/actions/workflows/deploy.yml/badge.svg)](https://github.com/CarolienConradie/read-flow/actions/workflows/deploy.yml)
[![Tests](https://img.shields.io/badge/tests-148_passing-4A7C59)](https://github.com/CarolienConradie/read-flow/actions/workflows/ci.yml)

> **ReadFlow** is a production-grade mobile app that helps you read faster, comprehend more, and retain longer — backed by AI, spaced repetition, and reading science. Built and shipped by a senior React Native engineer.

---

## Why I Built This

Reading comprehension is declining globally, yet most "speed reading" apps are snake oil — they measure how fast your eyes move without checking if you understood anything. **ReadFlow** is different: it measures both speed AND comprehension, then uses science-backed techniques to improve both.

I built this to prove I can take a product from idea → shipped → scaled, making every architectural decision with offline-first, performance, and real-world usage in mind.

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

## What Makes This Senior-Level

### 🏗 Architecture
- **Offline-first 3-tier caching** — Bundled content → AsyncStorage → Firestore, with graceful degradation at every level
- **SM-2 spaced repetition** — The same algorithm powering Anki, adapted for reading comprehension review
- **Precomputed analytics** — Client-side aggregation with Firestore-backed persistence; no expensive queries
- **AI service layer** — Cloud Functions hold the Anthropic key server-side (never ships in the bundle), with JSON Schema structured output for guaranteed-valid responses

### 🔬 Science-Backed Scoring
- **Effective WPM** = raw WPM × comprehension (the honest metric that penalises skimming)
- **Reading telemetry** — scroll regressions, time-to-first-scroll capture reading quality beyond just speed
- **Session validity classification** — detects skimming vs genuine reading vs struggling

### 🧠 AI Features
- **AI passage generation** — user-configurable topic + difficulty, Claude-generated content
- **"Explain this to me"** — tap any quiz question for an AI explanation of the concept
- **Weekly AI review** — personalised reading summary with strengths, focus areas, and tips

### 📱 Production Polish
- **EAS Build** — iOS TestFlight + Android internal track configured
- **Dark mode** — system preference + manual override
- **Haptic feedback** — comprehensive throughout (selection, navigation, completion)
- **Daily goal + streak system** — with motivational messages and milestone celebrations
- **CI/CD** — GitHub Actions with Firebase deploy (hosting + Firestore rules; Cloud Functions deploy separately — see [Deploy Cloud Functions](#deploy-cloud-functions)), preview deploys for PRs
- **ESLint 9 flat config** — TypeScript 5.7 strict mode throughout

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Expo SDK 54 · React Native 0.81 |
| **Language** | TypeScript 5.7 (strict) |
| **State** | Zustand 5 with Redux DevTools |
| **Auth & DB** | Firebase Auth + Firestore |
| **Navigation** | React Navigation 7 (Stack + Bottom Tabs) |
| **AI** | Claude (via Cloud Functions + @anthropic-ai/sdk) |
| **Offline** | AsyncStorage (3-tier caching) |
| **Charts** | react-native-svg |
| **CI/CD** | GitHub Actions (lint · typecheck · test · web build) + Firebase deploy |
| **Crash Reporting** | Sentry (integrated) |
| **Testing** | Jest + @testing-library/react-native (148 tests) |

---

## Screens (14 Total)

| Screen | What It Does |
|--------|-------------|
| **Splash** | Animated logo, restores Firebase auth session |
| **Onboarding** | 3-slide carousel (first launch) |
| **Login / Signup** | Email/password + Google Sign-In |
| **Forgot Password** | Firebase reset email flow |
| **Home Dashboard** | Daily goal ring, streak, AI weekly review, stats, recent sessions |
| **Session Setup** | Difficulty/category filters, AI passage generation |
| **Reading** | Timed reader with font control, scroll telemetry, pause/resume |
| **Comprehension** | Multi-choice quiz with AI "Explain this" feature |
| **Results** | Animated grade circle, WPM/comprehension breakdown, coaching |
| **Analytics** | WPM trend, comprehension bar chart, consistency heatmap |
| **Profile** | Dark mode toggle, daily reminder, goal settings, stats |
| **Review Session** | SM-2 spaced repetition card review |

---

## Scoring System

```
Effective WPM = WPM × (Comprehension / 100)
Adjusted Score = WPM percentile × comprehension × difficulty multiplier

Grades: S (90-100), A (80-89), B (65-79), C (50-64), D (35-49), F (<35)

WPM Benchmarks: <150 Building | 150-238 Below Avg | 238-350 Average | 350-500 Fast | 500+ Speed Reader
```

---

## Getting Started

```bash
# Clone & install
git clone https://github.com/CarolienConradie/read-flow.git
cd read-flow/mobile
npm install

# Configure Firebase
cp .env.example .env
# Fill in EXPO_PUBLIC_FIREBASE_* values from Firebase Console

# Run
npx expo start
```

### Deploy Cloud Functions

```bash
# Requires Firebase Blaze plan for Claude API access
cd functions
npm install
npm run deploy
firebase functions:secrets:set ANTHROPIC_API_KEY
```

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
│       ├── screens/         # 14 screen components
│       ├── services/        # Passage + AI service layers
│       ├── store/           # 6 Zustand stores
│       ├── types/           # Shared TypeScript types
│       └── utils/           # Scoring, analytics, haptics, etc.
├── functions/               # Cloud Functions (Node.js 22)
│   └── src/index.ts         # generatePassage, explainQuestion, etc.
├── packages/shared/         # Code shared between workspaces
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
└── firestore.rules          # Security rules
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

**148 tests, 21 test suites** — covering stores, utilities, services, hooks, and components.

```bash
cd mobile
npm test              # Run all tests
npm run test:coverage # Coverage report
npm run lint          # ESLint 9 flat config
```

---

## License

All rights reserved (viewing only). See [LICENSE](LICENSE).
