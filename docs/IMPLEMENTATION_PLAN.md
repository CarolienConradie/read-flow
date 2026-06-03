# ReadFlow — Phased Implementation Plan

> Companion to `PRODUCT_AUDIT.md`. Turns the audit's findings into a sequenced, shippable plan.
> **Assumptions:** solo/small AI-assisted team; incremental delivery on the existing Expo +
> Firebase stack; every milestone leaves the app in a shippable state. Effort sizes (S ≈ 1–2 days,
> M ≈ 3–5 days, L ≈ 1–2 weeks, XL ≈ 2–3 weeks) are planning aids, not promises.

---

## Milestone map (the narrative)

| Milestone | Phases | Outcome | The win |
|---|---|---|---|
| **A — Trustworthy core** | 0, 1, 2 | Honest metric + repositioning, no new infra | The app stops lying; trust restored |
| **B — Infinite content** | 3, 4 | Backend + AI passage/question generation | Content wall gone; never run out |
| **C — Real learning** | 5 | Active recall + comprehension depth | Biggest learning-science upgrade |
| **D — Retention moat** | 6 | Spaced-repetition retention layer | The mission's missing half; the moat |
| **E — Your content + business** | 7, 8, 9 | BYO content, habit hardening, monetization | The paid wedge + growth |

### Dependency graph

```
Phase 0 (stabilize) ─┐
Phase 1 (metric) ────┤  (independent, do first — Milestone A)
Phase 2 (copy) ──────┘

Phase 3 (backend) ───────────► Phase 4 (AI content) ─┐
                          └──► Phase 5 (active recall)─┤
                          └──► Phase 6 (retention) ────┤──► Phase 7 (BYO content)
                                                       │
Phase 6 (retention metric) ──────────────────────────► Phase 8 (habit/analytics)
Phases 4+6+7 (value to sell) ────────────────────────► Phase 9 (monetization)
```

**Critical path to a defensible product:** 1 → 3 → 4 → 6. Everything else strengthens around it.

---

# MILESTONE A — Trustworthy Core

*No new infrastructure. This is the "stop the app from lying" milestone and it gates everything —
do not build AI features on top of a fake metric.*

## Phase 0 — Stabilize what's in flight  ·  Effort: S  ·  Risk: low

**Goal:** finish the bug fixes already in the working tree and get to a known-good baseline.

- [ ] Reload-test the streak + daily-goal timezone fixes (`progressStore.ts` `localDateStr`,
      `goalStore.ts` `todayKey`, `ResultsScreen.tsx` unconditional `recordSession`, focus-refresh in
      `HomeDashboardScreen.tsx`).
- [ ] Confirm: one fresh session → goal ring ticks to 1/1, streak shows 1, no crash.
- [ ] Commit the fixes (currently uncommitted in the working tree).
- [ ] Quick regression pass on the session flow end-to-end (setup → read → comprehension → results → home).

**Acceptance:** completing a session today increments both the daily goal and the streak on Home
without an app restart.

## Phase 1 — Metric integrity  ·  Effort: M  ·  Risk: medium (touches scoring + session)

**Goal:** make the speed number honest. A scroll-to-bottom-in-5-seconds session must read as
*"that wasn't reading"*, never as an S grade.

- [ ] **Instrument the reading session** in `ReadingScreen.tsx`:
      capture `regressions` (scroll-backs), `timeToFirstScroll`, `dwellMsPerScreen`, and total
      time-text-was-on-screen. Pass through to the result.
- [ ] **Effective WPM** in `utils/scoring.ts`: `effectiveWpm = round(wpm × comprehensionFraction)`.
- [ ] **Validity gating** in `scoring.ts`: classify each session
      `valid | too_fast | too_slow | low_comprehension` using plausible dwell floors
      (e.g. implied wpm > ~600 *and* comprehension ≤ chance → `too_fast`).
- [ ] **Sanity caps**: clamp/flag impossible wpm instead of displaying 2376.
- [ ] **Surface Effective WPM as the hero metric** in `ResultsScreen.tsx` and
      `HomeDashboardScreen.tsx`; raw wpm becomes secondary.
- [ ] **Don't celebrate low-validity sessions** — replace the grade hero with a gentle
      *"Looks like you skimmed — read it through to score this one"* state.

**Data model (`types/index.ts`):** add to `SessionResult` / `ReadingSession`: `effectiveWpm`,
`validity`, `regressions`, `timeToFirstScroll`. Update `computeStats` to average **effective** wpm.

**Acceptance:** a deliberately-skimmed session is flagged `too_fast`, shows no S grade, and does not
inflate the dashboard average; a genuine read still scores normally.

## Phase 2 — Repositioning & UX honesty  ·  Effort: S–M  ·  Risk: low  ·  *can run parallel to Phase 1*

**Goal:** drop the "read faster" promise the science can't back; lead with "read better, remember more."

- [ ] Rewrite `ONBOARDING_SLIDES` (`constants/index.ts`) and `OnboardingScreen` copy.
- [ ] Update Home CTA / motivational messages (`utils/motivationalMessages.ts`) and Results copy.
- [ ] Make `getWpmFeedback` honest about the speed/comprehension tradeoff (no "push to 350+" framing
      detached from comprehension).
- [ ] Add a 2-minute **onboarding calibration read** to set a starting level honestly.

**Acceptance:** nothing in the user-facing flow promises dramatic speed gains; speed is framed as a
byproduct of comprehension.

---

# MILESTONE B — Infinite, Fresh Content

*The content wall (12 passages) is the engagement killer. This milestone removes it permanently.*

## Phase 3 — Backend foundation  ·  Effort: L  ·  Risk: medium (new infra)

**Goal:** an enabling layer for all AI work. No user-facing feature ships here — but everything after
depends on it.

- [ ] Stand up **Firebase Cloud Functions** (you're already on Firebase).
- [ ] **Move content out of the bundle:** migrate `SAMPLE_PASSAGES`/`SAMPLE_QUESTIONS` into a
      Firestore `passages` collection; client lazy-loads + caches (extends the existing offline-first
      pattern in `sessionStore`/AsyncStorage).
- [ ] **Secret management:** Anthropic API key lives server-side only.
      ⚠️ *Never* put it in an `EXPO_PUBLIC_*` var — those are readable in the shipped bundle.
- [ ] Define the client→function contract (callable functions or HTTPS + Firebase Auth token).
- [ ] (Optional now) server-side session-write validation hook to prevent metric spoofing later.

**Acceptance:** the app loads passages from Firestore with no library hardcoded in the binary; a
Cloud Function can call Claude with a server-held key.

## Phase 4 — AI content engine  ·  Effort: XL  ·  Risk: medium (cost/quality)

**Goal:** unlimited, fresh, difficulty-targeted passages and questions. Kills the content wall *and*
MCQ memorization in one build.

- [ ] `generatePassage()` — Claude API, targeted by **readability** (Flesch-Kincaid), topic, length.
      Use **prompt caching** (see the `claude-api` skill) to keep cost down.
- [ ] `generateQuestions()` — typed questions (`literal | inference | main_idea | vocabulary`) +
      answer rationales.
- [ ] **Pre-generate + cache a buffer** of passages per user so sessions stay instant and
      offline-tolerant.
- [ ] **Per-user generation caps** (also the seed of the free/paid boundary).
- [ ] Derive `difficultyLevel` from readability so generated content slots into the adaptive engine.

**Data model:** extend `Passage` with `source: 'curated'|'generated'|'imported'`, `ownerId?`,
`readability`; extend `Question` with `type`, `bloomLevel`, `rationale`, optional `options`.

**Acceptance:** a user can do a fresh, never-before-seen session every day indefinitely; questions
differ across attempts on the same topic; difficulty tracks the target.

---

# MILESTONE C — Real Learning

## Phase 5 — Active recall & comprehension depth  ·  Effort: L  ·  Risk: medium

**Goal:** move from recognition (MCQ) to recall (the generation effect) — the highest-leverage
learning-science upgrade.

- [ ] `scoreRecall()` Cloud Function — user writes a free-text summary; Claude grades
      completeness/accuracy vs the source passage.
- [ ] Add a recall step to the session flow before/with the MCQ (`ComprehensionScreen` → new
      `RecallScreen` or a first step).
- [ ] **Per-type comprehension scoring** + feedback ("your literal recall is strong; inference lags").
- [ ] Optional inference / critical-reading prompt ("what did the author assume?").

**Data model:** add `recallScore?` and `comprehensionByType` to the session.

**Acceptance:** a session includes a graded free-recall step; results break comprehension down by
question type.

---

# MILESTONE D — Retention Moat

## Phase 6 — Spaced-repetition retention layer  ·  Effort: XL  ·  Risk: medium

**Goal:** implement the half of the mission that doesn't exist today — turn reading into *retained
knowledge*. This is the moat (Readwise's whole business) and the clearest path to paid value.

- [ ] **Knowledge extraction:** a function distills 2–3 atomic claims/facts per passage into recall
      cards (`KnowledgeItem`).
- [ ] **Scheduling:** implement **FSRS** (modern, open) — or SM-2 as a simpler v1.
- [ ] **In-session reviews:** surface due items at the start of future sessions ("Yesterday you read
      about thermohaline circulation — what does it do?").
- [ ] **Retention rate** metric on the dashboard + in analytics.
- [ ] `ReviewEvent` logging (again/hard/good/easy).

**Data model:** new `KnowledgeItem` and `ReviewEvent` collections (schemas in `PRODUCT_AUDIT.md` §6).

**Acceptance:** facts from past reading resurface on a spaced schedule; the user can see a retention
rate that improves with review.

---

# MILESTONE E — Your Content + Business

## Phase 7 — Bring-Your-Own-Content  ·  Effort: XL  ·  Risk: medium  ·  *the differentiator*

**Goal:** let users practice on *their own* reading — the feature people pay for and recommend.

- [ ] `ingestUserContent()` — accept a URL / pasted text / PDF; clean it; compute readability.
- [ ] Auto-generate questions + knowledge items for imported content (reuses Phases 4 & 6).
- [ ] Expo **share-sheet** integration ("Share to ReadFlow" from any app/browser).
- [ ] Library UI for a user's imported pieces.

**Acceptance:** a user shares an article URL and gets a full ReadFlow session (read → recall →
questions → banked knowledge) on it.

## Phase 8 — Habit hardening & analytics  ·  Effort: M–L  ·  Risk: low  ·  *can start after Phase 6*

**Goal:** make the loop sticky and the dashboard fast.

- [ ] **Streak repair / freeze** (Duolingo's most retention-positive mechanic).
- [ ] **Weekly review ritual** — a slightly longer session reviewing the week's knowledge items
      (gives the streak a *meaningful* payoff).
- [ ] **Substantive notifications** via existing `utils/notifications.ts` ("3 ideas due for a
      10-second review" > "don't lose your streak").
- [ ] **Precomputed stats rollups** (`UserStatsRollup`, updated on session write) so Home stops
      pulling 200 docs per load.
- [ ] Variable rewards / surprise "you remembered this from 5 days ago" moments.

**Acceptance:** a missed day no longer nukes motivation; the dashboard reads one rollup doc.

## Phase 9 — Monetization & expansion  ·  Effort: L+  ·  Risk: business  ·  *ongoing*

**Goal:** capture the value the previous milestones created.

- [ ] **Free tier:** limited daily generated passages, basic stats, streak.
- [ ] **Pro (~$8–12/mo):** unlimited generation, BYO content, active-recall scoring, retention layer,
      advanced analytics, AI coach. Wire a paywall to the per-user caps from Phase 4.
- [ ] **Later wedges:** Education (teacher dashboards, assigned reading) and Enterprise L&D
      (verified read-and-understood for policies/onboarding).

**Acceptance:** a clear free→paid boundary tied to the genuinely valuable features (content,
retention, BYO) — not to speed.

---

## How to use this plan

- **Start at Phase 0 → 1 → 2** (Milestone A). Low risk, no infra, restores trust, ships in days.
- **Don't skip Phase 3** before any AI feature — the API key cannot live in the app.
- **The critical path** to a defensible, paid product is **1 → 3 → 4 → 6**. If you only chase one
  thread, chase that.
- Phases 2 and 8 can run in parallel with their neighbors; everything in Milestones B–D is gated by
  the Phase 3 backend.
```
