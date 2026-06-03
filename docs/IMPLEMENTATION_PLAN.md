# ReadFlow — Phased Implementation Plan

> Companion to `PRODUCT_AUDIT.md`. Turns the audit's findings into a sequenced, shippable plan.
> **Assumptions:** solo/small AI-assisted team; incremental delivery on the existing Expo +
> Firebase stack; every milestone leaves the app in a shippable state. Effort sizes (S ≈ 1–2 days,
> M ≈ 3–5 days, L ≈ 1–2 weeks, XL ≈ 2–3 weeks) are planning aids, not promises.

---

## 📍 Status — free-tier v1 re-scope (updated 2026-06-03)

**Decision:** the first iteration ships on **free tiers only** — no paid infrastructure and no Claude
API spend. The only thing that forces payment is **Firebase Cloud Functions** (they require the Blaze
plan); **Firestore + Auth are free** on the Spark plan, so the content→Firestore work is kept. The
`functions/` scaffold stays in the repo **dormant** — undeployed functions cost nothing — ready for a
later "paid v2."

### ✅ Done (free, already in the app)
- **Phase 0** — stabilized streak + daily-goal (timezone fixes).
- **Phase 1** — metric integrity: Effective WPM, validity gating, reading telemetry, skim handling.
- **Phase 2** — repositioning copy ("read better, remember more") + honest WPM feedback.
- **Phase 3a** — content moved out of the bundle (Firestore loader + AsyncStorage cache + bundled
  fallback); dead Express backend removed; `firebase.json` / rules / seed script / setup docs scaffolded.
- **Content expansion** — library doubled **12 → 24 passages** (96 questions), bundled, no deploy.
- **Phase 6 (free variant)** — spaced-repetition **retention layer** (simplified SM-2, client-side,
  AsyncStorage, reuses existing questions). The audit's "moat", with zero AI cost.
- **Phase 8 (habit polish)** — real local-notification scheduling (`expo-notifications` behind a
  graceful dynamic import — activates on install + a dev build) and a **weekly review ritual**; removed
  the dead `axios` dep. **Decision:** the streak stays **strict** for v1 (no freeze) — revisit if churn
  shows it's needed.

### 🆓 Remaining for the free v1 (feature-complete — these are ship steps, not features)
- **Device QA** of the full flow (the one thing I can't run from here).
- **Activate notifications:** `npx expo install expo-notifications` + a dev/standalone build (Expo Go
  dropped notification support in SDK 53+).
- *(Optional)* deploy the **free** Firestore content half (rules + seed) so content can grow without
  app releases; add more bundled passages; the deferred onboarding calibration read.
- **Distribution:** app icon/splash, EAS build + store submission (beyond code).

### 💳 Deferred to a paid v2 (needs Blaze + an Anthropic key)
- **Phase 3b** — deploy the Cloud Functions scaffold.
- **Phase 4** — AI passage/question generation.
- **Phase 5** — AI free-recall scoring.
- **Phase 7** — Bring-Your-Own-Content (depends on AI question generation).
- **Phase 9** — monetization (and the AI-extracted `KnowledgeItem` upgrade to the retention layer).

> The phase-by-phase detail below is the **original full plan**, kept as the reference for the paid
> track. Each heading now carries a status tag, with a short note where what shipped differs from the
> original spec.

---

## Milestone map (the narrative)

| Milestone | Phases | Status (free v1) | Outcome |
|---|---|---|---|
| **A — Trustworthy core** | 0, 1, 2 | ✅ done | Honest metric + repositioning |
| **B — Infinite content** | 3a · 3b, 4 | 🆓 3a done (24 passages) · 💳 4 deferred | Content wall addressed for v1 |
| **C — Real learning** | 5 | 💳 deferred (needs AI) | Active recall / comprehension depth |
| **D — Retention moat** | 6 | ✅ done (free SM-2 variant) | Spaced-repetition retention |
| **E — Your content + business** | 7, 8, 9 | ✅ 8 done · 💳 7, 9 deferred | Habit polish (free) + paid wedge |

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

**Original critical path to a defensible *paid* product:** 1 → 3 → 4 → 6.
**Free-v1 path actually taken:** 1 → 2 → 3a → content expansion → 6 (free SM-2) → 8.

---

# MILESTONE A — Trustworthy Core

*No new infrastructure. This is the "stop the app from lying" milestone and it gates everything —
do not build AI features on top of a fake metric.*

## Phase 0 — Stabilize what's in flight  ·  Effort: S  ·  Risk: low  ·  ✅ DONE

**Goal:** finish the bug fixes already in the working tree and get to a known-good baseline.

- [x] Reload-test the streak + daily-goal timezone fixes (`progressStore.ts` `localDateStr`,
      `goalStore.ts` `todayKey`, `ResultsScreen.tsx` unconditional `recordSession`, focus-refresh in
      `HomeDashboardScreen.tsx`).
- [x] Confirm: one fresh session → goal ring ticks to 1/1, streak shows 1, no crash.
- [x] Commit the fixes.
- [x] Quick regression pass on the session flow end-to-end (setup → read → comprehension → results → home).

**Acceptance:** completing a session today increments both the daily goal and the streak on Home
without an app restart. ✅

## Phase 1 — Metric integrity  ·  Effort: M  ·  Risk: medium  ·  ✅ DONE

**Goal:** make the speed number honest. A scroll-to-bottom-in-5-seconds session must read as
*"that wasn't reading"*, never as an S grade.

- [x] **Instrument the reading session** in `ReadingScreen.tsx`: capture `regressions` (scroll-backs)
      and `timeToFirstScroll`. *(Deferred `dwellMsPerScreen` as over-engineered for now.)*
- [x] **Effective WPM** in `utils/scoring.ts`: `effectiveWpm = round(wpm × comprehensionFraction)`.
- [x] **Validity gating** in `scoring.ts`: `valid | too_fast | too_slow | low_comprehension`
      (≥1200 wpm, or >600 wpm with <50% comprehension → `too_fast`).
- [x] **Sanity caps**: implausible wpm is flagged, not displayed as a record.
- [x] **Surface Effective WPM as the hero metric** in `ResultsScreen` and `HomeDashboard`; raw wpm secondary.
- [x] **Don't celebrate skims** — skim shows a "That was a skim" state, isn't saved, doesn't credit the goal.

**Acceptance:** a skimmed session is flagged `too_fast`, shows no grade, and doesn't inflate the
dashboard average; a genuine read scores normally. ✅

## Phase 2 — Repositioning & UX honesty  ·  Effort: S–M  ·  Risk: low  ·  ✅ DONE

**Goal:** drop the "read faster" promise the science can't back; lead with "read better, remember more."

- [x] Rewrite `ONBOARDING_SLIDES` (`constants/index.ts`) and `OnboardingScreen` copy.
- [x] Update Home CTA / motivational messages (`utils/motivationalMessages.ts`) and Results copy.
- [x] Make `getWpmFeedback` honest about the speed/comprehension tradeoff (dropped "push to 350+" + eye-tricks).
- [ ] Add a 2-minute **onboarding calibration read** to set a starting level honestly. *(Deferred — it's a
      flow/feature change rather than copy; revisit before ship or with the content track.)*

**Acceptance:** nothing in the user-facing flow promises dramatic speed gains; speed is framed as a
byproduct of comprehension. ✅

---

# MILESTONE B — Infinite, Fresh Content

*The content wall (12 passages) is the engagement killer. For free v1 it's addressed by expanding the
bundled library; infinite AI generation is deferred to paid v2.*

## Phase 3 — Backend foundation  ·  Effort: L  ·  Risk: medium  ·  🆓 3a DONE · 💳 3b DEFERRED

**Goal:** an enabling layer for all AI work. No user-facing feature ships here — but everything after
depends on it.

- [x] **Move content out of the bundle:** Firestore `passages`/`questions` loader with AsyncStorage
      cache + **bundled fallback** (`services/passageService.ts`, `sessionStore`). *Free (Spark plan).*
- [x] Scaffold **Firebase Cloud Functions** (`functions/`), `firebase.json`, `.firebaserc`,
      `firestore.rules`, seed script, and `docs/BACKEND_SETUP.md`. *(Not deployed — 💳 needs Blaze.)*
- [x] **Secret management** designed: Anthropic key via Secret Manager, never in `EXPO_PUBLIC_*`.
- [x] Client→function contract defined (callable `generatePassage` / `health`).
- [ ] 💳 **Deploy** functions + run the seed (Blaze + Anthropic key) — *paid v2.*

> **Note vs. original spec:** the bundle is retained as an offline/first-run fallback rather than fully
> removed, so the app works with zero backend. Seeding/deploying the Firestore half is free; only the
> Functions deploy needs Blaze.

**Acceptance (free portion):** the app loads passages through the Firestore-capable service with a
bundled fallback, no library hard-wired as the only source. ✅ (Cloud Function call → paid v2.)

## Phase 4 — AI content engine  ·  Effort: XL  ·  Risk: medium  ·  💳 DEFERRED (paid v2)

**Goal:** unlimited, fresh, difficulty-targeted passages and questions. Kills the content wall *and*
MCQ memorization in one build. *Scaffolded in `functions/src/index.ts` (`generatePassage`); not deployed.*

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

> **Free-v1 substitute:** library expanded 12 → 24 bundled passages (no deploy, no cost).

---

# MILESTONE C — Real Learning

## Phase 5 — Active recall & comprehension depth  ·  Effort: L  ·  Risk: medium  ·  💳 DEFERRED (paid v2)

**Goal:** move from recognition (MCQ) to recall (the generation effect) — the highest-leverage
learning-science upgrade. *Needs server-side LLM grading → paid.*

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

## Phase 6 — Spaced-repetition retention layer  ·  Effort: XL  ·  Risk: medium  ·  ✅ DONE (free variant)

**Goal:** implement the half of the mission that doesn't exist today — turn reading into *retained
knowledge*. This is the moat (Readwise's whole business) and the clearest path to paid value.

**What shipped (free v1):** instead of AI-extracted knowledge cards, the layer **reuses each passage's
existing comprehension questions** as review cards — zero AI, zero cost.

- [x] **Review cards:** on a completed (non-skim) read, the passage's questions are enqueued
      (`store/reviewStore.ts`, `ResultsScreen` integration). *(Free substitute for AI `KnowledgeItem` extraction.)*
- [x] **Scheduling:** simplified **SM-2** (ease/interval/repetitions/lapses), first review next day.
- [x] **In-session reviews:** a "N cards due" card on Home opens `ReviewSession` (MCQ + corrective feedback).
- [x] Persistence: AsyncStorage per user (`utils/dates.ts` for timezone-safe due dates).
- [ ] **Retention-rate** dashboard metric. *(Deferred — due-count card shipped; rate stat is a small follow-up.)*
- [ ] `ReviewEvent` history + Firestore sync. *(Deferred — local-only for v1; both are free to add later.)*

**Data model:** `ReviewItem` (in `types/index.ts`) instead of the original `KnowledgeItem`/`ReviewEvent`
collections. AI-extracted knowledge items are the paid-v2 upgrade.

**Acceptance:** facts from past reading resurface on a spaced schedule. ✅ (Retention-rate stat → follow-up.)

---

# MILESTONE E — Your Content + Business

## Phase 7 — Bring-Your-Own-Content  ·  Effort: XL  ·  Risk: medium  ·  💳 DEFERRED (paid v2)

**Goal:** let users practice on *their own* reading — the feature people pay for and recommend.
*Auto-question-generation needs AI → paid.*

- [ ] `ingestUserContent()` — accept a URL / pasted text / PDF; clean it; compute readability.
- [ ] Auto-generate questions + knowledge items for imported content (reuses Phases 4 & 6).
- [ ] Expo **share-sheet** integration ("Share to ReadFlow" from any app/browser).
- [ ] Library UI for a user's imported pieces.

**Acceptance:** a user shares an article URL and gets a full ReadFlow session (read → recall →
questions → banked knowledge) on it.

## Phase 8 — Habit hardening & analytics  ·  Effort: M–L  ·  Risk: low  ·  ✅ DONE (free v1 subset)

**Goal:** make the loop sticky and ship-ready. *All client-side / free.*

- [ ] **Streak repair / freeze** — *deferred by decision: the streak stays strict for v1.*
- [x] **Weekly review ritual** — a longer weekly pass over the week's review cards (`ReviewSession`
      `weekly` mode + dashboard card), recorded so it surfaces ~once a week.
- [x] **Substantive notifications** — real `expo-notifications` scheduling behind a graceful dynamic
      import (`utils/notifications.ts`); the Profile reminder UI now drives it. Activates on
      `npx expo install expo-notifications` + a dev build.
- [ ] **Precomputed stats rollups** — *skipped for v1 (only matters with sessions in Firestore at scale).*
- [ ] Variable rewards / "you remembered this" surprises — *optional polish, not done.*

**Acceptance:** reviews + reading are surfaced via (real) reminders; weekly consolidation gives the
habit a payoff. ✅ (Streak freeze intentionally out of scope for v1.)

## Phase 9 — Monetization & expansion  ·  Effort: L+  ·  Risk: business  ·  💳 DEFERRED (paid v2)

**Goal:** capture the value the previous milestones created. *No paid features in v1 by design.*

- [ ] **Free tier:** limited daily generated passages, basic stats, streak.
- [ ] **Pro (~$8–12/mo):** unlimited generation, BYO content, active-recall scoring, AI retention
      upgrade, advanced analytics, AI coach. Wire a paywall to the per-user caps from Phase 4.
- [ ] **Later wedges:** Education (teacher dashboards, assigned reading) and Enterprise L&D
      (verified read-and-understood for policies/onboarding).

**Acceptance:** a clear free→paid boundary tied to the genuinely valuable features (content,
retention, BYO) — not to speed.

---

## How to use this plan

- **Free v1 is feature-complete:** Milestone A ✅, content expansion ✅, retention moat ✅, habit
  polish ✅ (notifications + weekly review; streak kept strict by choice). What's left is **device QA,
  activating notifications (install + dev build), and distribution** — not feature work.
- **The `functions/` scaffold is dormant and free** while undeployed. When you're ready to pay,
  follow `docs/BACKEND_SETUP.md` to unlock Phases 3b → 4 → 5 → 7 → 9.
- **Don't deploy Cloud Functions for v1** — they force the Blaze plan. The Firestore content half
  (rules + seed) is free to deploy whenever you want content to grow without app releases.
- Phases 2 and 8 can run in parallel with their neighbors.
```
