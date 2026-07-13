# ADR 0001: Zustand over Redux for State Management

**Date:** 2026-07-13

**Status:** Accepted

## Context

ReadFlow needs client-side state management for auth, reading sessions, progress tracking, spaced-repetition reviews, and UI preferences. The app must work offline-first and sync with Firestore when connectivity is available.

Options considered:
- **Redux Toolkit** — industry standard, well-understood patterns, great DevTools
- **Zustand** — minimal boilerplate, hook-based, built-in persistence middleware
- **Jotai / Recoil** — atomic state, good for fine-grained re-renders
- **React Context + useReducer** — built-in, zero deps

## Decision

Use **Zustand** (v5 at time of writing) for all global state.

## Rationale

1. **Boilerplate.** A Zustand store is a single function call with no action creators, reducers, or dispatch. This matters for a ~15-screen app where most state is local to a feature.

2. **Offline persistence.** Zustand's `persist` middleware wraps AsyncStorage trivially. Redux would need `redux-persist`, adding another layer.

3. **TypeScript ergonomics.** Zustand stores infer types from the initial state object with zero extra effort. Redux Toolkit's `createSlice` is close but still requires type exports for selectors and dispatch.

4. **Bundle size.** Zustand is ~1KB gzipped vs ~11KB for Redux Toolkit + React-Redux.

5. **DevTools.** Zustand v5 supports the Redux DevTools protocol via middleware, giving the same debugging experience without the Redux overhead.

6. **Migration path.** If the app grows to need Redux patterns (e.g., middleware chains, normalized caches), Zustand composes well and migrating store logic is mechanical.

## Consequences

- Stores are standalone files with no global store registry (loading order managed by import).
- No built-in "entity adapter" for normalized data — review items are denormalised by design (self-contained cards).
- Team must agree on store boundaries (auth, session, progress, goals, reviews, preferences — each is independent).

## Related

- ADR-0003 (Offline-First Data Strategy)
- ADR-0005 (Type Sharing Between Frontend and Backend)
