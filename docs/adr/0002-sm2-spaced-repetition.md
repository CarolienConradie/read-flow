# ADR 0002: SM-2 Algorithm for Spaced Repetition

**Date:** 2026-07-13

**Status:** Accepted

## Context

Reading comprehension is improved by retrieval practice — revisiting and answering questions about previously read material. ReadFlow needs a spaced-repetition system to schedule review cards (comprehension questions) at optimal intervals.

## Decision

Implement a **simplified SM-2 algorithm** (modified from SuperMemo's 1987 paper) for scheduling question reviews.

## Rationale

1. **Evidence base.** SM-2 is the most validated open-source spaced-repetition algorithm with decades of user data. It's the foundation of Anki, the most popular SRS app.

2. **Simplicity.** SM-2 has three state variables per card (easiness factor, interval, repetition count) and one formula. This is easy to implement, test, and reason about — no neural networks or ML inference needed on-device.

3. **Client-side only.** Reviews happen offline. SM-2 requires no server-side computation; all state fits in AsyncStorage.

4. **Adaptive.** The easiness factor adjusts automatically: cards answered correctly get longer intervals; cards answered wrong reset and shorten.

### Modifications from canonical SM-2

- **Grade set.** Canonical SM-2 uses a 0–5 quality scale. We use binary (correct / incorrect) because comprehension questions have definite right/wrong answers. A binary pass/fail maps to grades 4 (correct) and 0 (incorrect).
- **Initial interval.** We start at 1 day (not 1 day for first correct, then 6 days). This is more conservative for early reviews.
- **Lapse handling.** We track a `lapses` counter for analytics. After 3 lapses on a card, the easiness factor is penalised more aggressively.

### Algorithm

```
IF answer is correct:
  IF repetitions == 0: interval = 1 day
  IF repetitions == 1: interval = 6 days
  ELSE: interval = round(interval * ease)
  repetitions += 1

IF answer is incorrect:
  interval = 1 day
  repetitions = 0
  lapses += 1
  ease = max(1.3, ease - 0.2)

Ease factor starts at 2.5, minimum 1.3.
```

## Consequences

- Review cards are denormalised (question text, options, and answer stored in each card). This avoids Firestore lookups during offline review.
- "Weekly review" mode collects all cards created in the last 7 days regardless of due status, giving a consolidated retrieval session.
- The algorithm is purely heuristic — no ML personalisation. This is acceptable for an MVP; a future version could use response-time data to refine intervals.

## Related

- ADR-0003 (Offline-First Data Strategy)
- `reviewStore.ts` implements the algorithm
