# ADR 0003: Offline-First Data Strategy

**Date:** 2026-07-13

**Status:** Accepted

## Context

ReadFlow is a reading training app. Users read on their commute, in bed, on flights — frequently without connectivity. The app must work fully offline while also syncing data to Firestore for cross-device access and analytics.

## Decision

Adopt a **local-first, cloud-sync** architecture with three tiers of data storage:

| Tier | Storage | Speed | Persistence |
|---|---|---|---|
| 1. In-memory (Zustand) | RAM | Instant | Session only |
| 2. AsyncStorage | Device disk | ~5ms | Survives restart |
| 3. Firestore | Cloud | ~100-500ms | Survives device loss |

## Data Flow Patterns

### Pattern A: Content Loading (Passages)

1. **Bundled** content serves as the instant synchronous fallback — the 24 passages ship with the app and load on mount.
2. **AsyncStorage cache** is checked next (seeded from Firestore on previous runs).
3. **Firestore** is queried in the background. If new content exists, it updates the cache and Zustand store.

### Pattern B: Session Save (Write-Heavy)

1. User completes a reading session.
2. Session result is written to **AsyncStorage immediately** (optimistic).
3. **Firestore** write fires in the background. If it fails (offline), it's retried on next app launch via the progress store's `loadProgress` sync.

### Pattern C: Spaced Repetition (Entirely Local)

- Review cards (SM-2 state) live in AsyncStorage only. No Firestore sync.
- This avoids complex CRDT-style merge conflicts for scheduling data that is device-specific.

## Why Not Firestore as Source of Truth?

1. **Latency.** Firestore reads take 100-500ms. AsyncStorage reads take ~5ms. For the Session Setup screen where users browse passages, sub-100ms feel matters.

2. **Offline.** Firestore's offline persistence works but has size limits (typically ~10MB on mobile). AsyncStorage is unbounded in practice.

3. **Simplicity.** The 3-tier read pattern (memory → AsyncStorage → Firestore) is implemented in `passageService.ts` as a single async function. No offline SDK configuration needed.

## Consequences

- **Stale cache risk.** If the user clears AsyncStorage or reinstalls, cached data is lost until Firestore syncs. Bundled fallback mitigates this for passages.
- **No conflict resolution.** For session data, "last write wins" is acceptable because sessions are append-only (never edited).
- **Demo mode.** Demo users are fully local (no Firestore writes). This required separate save paths in `progressStore.ts` — an accidental complexity cost.

## Related

- ADR-0001 (Zustand over Redux)
- ADR-0002 (SM-2 Spaced Repetition)
- `passageService.ts`, `progressStore.ts`, `sessionStore.ts`
