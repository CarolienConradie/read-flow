# ReadFlow — Product & Engineering Audit

> A brutally honest strategic, learning-science, and architectural review, grounded in the
> actual code as of June 2026. Written from the combined perspective of a startup CTO,
> educational psychologist, and product strategist.

---

## 0. What ReadFlow actually is today (from the code, not the pitch)

Before any strategy, here is the product as it exists in the repo — because the gap between
the mission statement and the implementation *is* the story.

| Dimension | Reality in code |
|---|---|
| Content library | **12 passages**, all ~190–245 words, hardcoded in `constants/passages.ts` |
| Comprehension bank | **48 multiple-choice questions** (4 per passage), hardcoded, fixed answers |
| Speed metric | `wpm = wordCount ÷ (scroll-to-end seconds)` — `utils/scoring.ts` |
| "Finished reading" | Scroll position ≥ 95% (`ReadingScreen.tsx`) — no reading verification |
| Score | `0.4·min(wpm/350,1) + 0.6·comprehension`, ×difficulty (1.0/1.25/1.5), capped 150 |
| Adaptivity | Rule-based decision tree over last 7 sessions (`adaptiveDifficulty.ts`) |
| Retention | **None.** No review, no spaced repetition, no re-test, no memory model |
| Habit layer | Streak (consecutive local days) + daily goal (default 1 session) |
| Persistence | Firestore (`sessions` collection) mirrored to AsyncStorage; offline-first |
| "AI" | None yet |

**The mission says four things — read faster, comprehend better, *retain* better, build habits.
The code delivers two (speed measurement + habit), measures the first one invalidly, and does
not implement retention at all.** That is the central finding everything below elaborates.

---

## 1. Executive Summary

ReadFlow is a well-crafted, beautifully designed **reading-speed tester with a habit loop bolted
on**. The engineering quality of the client is genuinely good: clean Zustand stores, offline-first
sync, thoughtful UX states, a coherent design system. As a *vibe* and a *shell*, it is ahead of
most indie reading apps.

But as a *reading-improvement platform*, it has three existential problems:

1. **The core metric is invalid and trivially gameable.** WPM is computed from how fast you scroll
   to the bottom, with zero verification that reading occurred. The "2376 wpm / 25% comprehension"
   session you saw is not an outlier bug — it is the metric working exactly as written. 25% is
   chance on a 4-option question. The headline number measures *scrolling*, not *reading*.

2. **It is anchored to the weakest scientific claim in the entire category.** "Speed reading" in
   the dramatic sense (1000+ wpm, full comprehension) is not supported by the evidence
   (Rayner et al., 2016). A product named after, and leading with, speed is selling the part of
   the field that experts consider closest to a myth — while under-investing in the parts
   (comprehension, retention) that are real, durable, and defensible.

3. **The content wall is two weeks wide.** Twelve ~200-word passages and 48 fixed questions. A
   daily-habit product whose entire library is exhausted in under a fortnight, after which the
   "comprehension" test measures memorization and the "reading speed" measures recall. The habit
   loop you built has nothing to feed it.

The good news: **all three are fixable, and the fix points in the same direction** — toward a
comprehension- and retention-first product, powered by LLM-generated and user-supplied content,
where speed becomes an honest *byproduct* metric rather than a dishonest *headline* one. That
product is defensible, monetizable, and scientifically sound. The current one is a polished demo
of a category that has low trust for good reasons.

**If you do only three things:** (1) fix/replace the speed metric with a comprehension-gated
"effective WPM," (2) reposition from "read faster" to "read better and remember more," and (3)
break the content wall with AI generation. Everything else is downstream of these.

---

## 2. Product Category & Positioning

**Category today:** Speed-reading trainer (Spreeder, ReaderPro, Outread, Acceleread). This is a
crowded, low-differentiation, low-trust niche full of apps making claims they can't substantiate.
Hard place to build a durable brand.

**Where the value actually is** — and how the named competitors split the space:

- **Blinkist / Headway** — *summarization*. They don't make you a better reader; they read for
  you and compress. Value = time saved, not skill gained.
- **Speechify** — *modality shift* (TTS). Value = consume while doing other things.
- **Matter / Readwise Reader** — *read-it-later + highlights + spaced-repetition review*
  (Readwise's core). Value = **retention of what you already read.**
- **Anki / RemNote** — *retention engines*. Value = memory, via spaced repetition.
- **Speed-reading apps** — *skill drilling*. Value = (claimed) faster reading.

**The open, defensible position nobody owns well:** the bridge between *reading* and *remembering* —
a daily practice that measurably improves comprehension and **retention of real material the user
chooses**, with speed as a motivating-but-honest secondary metric. Readwise proves people pay for
retention; no one has paired it with a structured daily *training* loop and adaptive difficulty.

**Recommended one-liner shift:**
- From: *"Read faster."*
- To: *"Read better, remember more. A 10-minute daily workout for your reading brain."*

This keeps your habit loop and your gorgeous session UX, drops the indefensible claim, and moves
you into a category (retention/learning) where willingness-to-pay is proven.

---

## 3. Learning Science Evaluation

### 3.1 The speed-reading reality (be honest or lose trust)

The definitive review is **Rayner, Schotter, Masson, Potter & Treiman (2016), "So Much to Read,
So Little Time," *Psychological Science in the Public Interest*.** Its conclusions, bluntly:

- Skilled adult reading is ~**200–400 wpm**. Comprehension falls off sharply past ~**400–500 wpm**.
- The bottleneck is **language and cognitive processing, not eye movement**. You cannot "train your
  eyes" past the brain's parsing rate. Eye-movement drills give little durable transfer.
- **RSVP / single-word flashing** (the technique many speed apps use) removes the reader's ability
  to *regress* (re-fixate on something confusing), which **hurts** comprehension at speed.
- The reliable route to reading a given text faster is **becoming a better reader generally**:
  vocabulary, background knowledge, and practice. For a *specific* text, prior knowledge of the
  topic is the single biggest determinant of speed *with* comprehension.

**Implication for ReadFlow:** your headline promise is the one the science least supports. Keep
speed as a fun, motivating metric — but (a) make it valid, (b) never decouple it from
comprehension, and (c) tell users the truth: the gains come from skill, not eye tricks.

### 3.2 What the app does well, scientifically

- **Spacing the practice (daily).** Distributed practice is real and valuable. ✅
- **Testing after reading** (the comprehension check) invokes the **testing effect** — retrieval
  strengthens memory. ✅ (Roediger & Karpicke, 2006.) But see the limits below.
- **Difficulty adaptation** *toward* a target gestures at **desirable difficulty** (Bjork). The
  intent is right even if the implementation is thin.

### 3.3 Where it's "feels productive" rather than *is* productive

- **Recognition, not recall.** Multiple-choice (`ComprehensionScreen.tsx`) tests *recognition*,
  the weakest form of retrieval. The big wins come from **free recall / generation** ("write what
  you remember"), which the app doesn't do. This is the highest-leverage learning upgrade available.
- **Comprehension ≠ retention.** The test fires *immediately* after reading, measuring short-term
  working memory. There is **no delayed re-test**, so the app never measures — or builds — actual
  retention, despite retention being in the mission. The forgetting curve (Ebbinghaus) is entirely
  unaddressed.
- **No spaced repetition.** The single most evidence-based memory technique in existence is absent.
- **WPM as currently measured teaches the wrong behavior.** Because speed is rewarded and reading
  isn't verified, the app's incentive gradient literally points toward *skimming/scrolling faster*,
  which the science says destroys comprehension. You are gamifying the anti-goal.

### 3.4 The scoring model, critiqued

`adjustedScore = (0.4·normWPM + 0.6·comprehension) · difficultyMultiplier` (cap 150).

- Weighting comprehension 60% > speed 40% is a *good* instinct. 👍
- But `normWPM = min(wpm/350, 1)` means a fake 2376 wpm and an honest 350 wpm score identically on
  the speed term — so the cap hides the invalid-data problem instead of catching it.
- **Better:** define **Effective WPM = wpm × (comprehension as fraction)** and gate validity: if a
  session's wpm implies a per-word dwell time below a plausible floor (e.g. >600 wpm) *and*
  comprehension ≤ chance, flag it `low-validity` and don't celebrate it. A 2376 wpm / 25% session
  should read as *"that wasn't reading — try again,"* not an S-grade.

---

## 4. Core Reading System Design (the ideal training engine)

Design the daily loop around **comprehension and retention first, speed as a byproduct.**

### 4.1 The ideal daily loop (10 min)

1. **Warm-up (optional, 60s):** a pacing/chunking drill on a short text to prime focus.
2. **Read (3–5 min):** one passage at the user's desirable-difficulty level (target ~80%
   comprehension). Capture *rich telemetry*, not just total time (see §5).
3. **Active recall (1–2 min):** "In a sentence or two, what was the main point?" → free-text, scored
   by LLM. *Then* 2–3 targeted questions (mix of literal / inferential / main-idea).
4. **Reflect (30s):** one inference or critical-thinking prompt ("What did the author assume?").
5. **Bank knowledge:** the system extracts 2–3 key claims as **review items** with a schedule.
6. **Feedback:** Effective WPM, comprehension by question type, and one concrete coaching tip.
7. **Later days:** **spaced review** of banked items surfaces inside subsequent sessions.

This loop hits: spacing, testing effect, generation effect, desirable difficulty, *and* retention —
the four techniques with the strongest evidence — in one coherent ritual.

### 4.2 Speed sub-system (kept, but honest)

- Offer **chunk-highlight** and **guided-pacer** modes (a moving highlight at a target wpm) as
  *optional* trainers — these have modest but real benefit for breaking word-by-word habits.
- Always pair a speed trial with a comprehension check; report **Effective WPM** as the hero number.
- Track and surface **regressions / scroll-backs** as a *positive* signal of careful reading, not a
  penalty. (This also gives you reading-quality telemetry the metric desperately needs.)

### 4.3 Comprehension sub-system

- Question *types* tagged by Bloom level: literal recall, inference, main-idea, vocabulary-in-context.
- Free-recall summary as the primary retrieval event; MCQ as secondary.
- Per-type scoring so you can tell a user *"your literal recall is great; your inference lags."*

### 4.4 Retention sub-system (the missing half of the mission)

- Extract **knowledge items** (atomic claims/facts/definitions) per passage.
- Schedule with **FSRS** (modern, open, better than SM-2) or SM-2 as a simpler start.
- Surface due items as quick reviews at the start of future sessions ("Yesterday you read about
  thermohaline circulation — what does it do?").
- This is what turns "I read 200 articles" into "I *know* things," and it's the feature with the
  clearest willingness-to-pay (Readwise's whole business).

---

## 5. Architecture Review

The client architecture is clean and mostly right for its current scope. The problems are about
*where logic lives* and *what the reading session captures*.

**Strengths**
- Offline-first (AsyncStorage cache + Firestore sync) is the correct pattern and well implemented.
- Zustand stores are cohesive; navigation is sensible; design system is consistent.

**Limitations / risks**

1. **Content is in the app bundle.** `SAMPLE_PASSAGES`/`SAMPLE_QUESTIONS` ship with the binary. You
   cannot add content without an app release, and the library can never be personalized or scaled.
   → Move content to Firestore (or a backend), lazy-load, cache on device.

2. **The reading session is under-instrumented.** It records only *total elapsed time*. To measure
   reading honestly (and to power any AI coaching) you need: scroll velocity over time, dwell per
   screen, regression/scroll-back count, pauses, time-to-first-scroll, and visibility (did the
   text spend enough time on screen to be read at all). This is an architectural change to
   `ReadingScreen` + the session model, and it's a prerequisite for fixing the metric.

3. **All scoring is client-side and trusting.** Fine today, but the moment you add AI generation or
   any paid/competitive feature, you need a **server you control** — both to hold the Anthropic API
   key (never ship it in an Expo app; `EXPO_PUBLIC_*` vars are readable in the bundle) and to
   prevent metric spoofing. Cloud Functions (you're already on Firebase) is the path of least
   resistance.

4. **Home pulls up to 200 session docs on every load** to recompute stats client-side. Fine at
   hundreds of sessions; at thousands it's wasteful and slow. → Precompute **daily/weekly rollups**
   (a `stats` doc per user, updated on write) and read those for the dashboard; keep raw sessions
   for drill-down.

5. **No backend logic layer at all.** Everything non-trivial you want next (generation, free-text
   scoring, SRS scheduling, anti-abuse) wants server compute. Plan for a thin backend now.

**Recommended target architecture**

```
Expo client (offline-first cache)
      │
      ├── Firestore: users, passages, questions, sessions, knowledge_items, reviews, stats
      │
      └── Cloud Functions (the new piece):
            • generatePassage()       → Claude API (+ prompt caching), readability-targeted
            • generateQuestions()     → Claude API, typed + rationales
            • scoreRecall()           → Claude API, grades free-text summary vs passage
            • scheduleReviews()       → FSRS/SM-2
            • ingestUserContent()     → clean URL/PDF, compute readability, generate Qs
            • rollupStats()           → on session write, maintain per-user aggregates
```

Prompt caching on the passage text is important here for cost — the `claude-api` skill in this
environment is built around exactly that pattern.

---

## 6. Data Model Recommendations

Current `ReadingSession` is flat and speed-centric. Evolve toward separating **content /
performance / retention / habit**, and enrich the session with reading-quality telemetry.

```ts
// CONTENT — out of the bundle, supports curated + generated + user-imported
interface Passage {
  id: string;
  source: 'curated' | 'generated' | 'imported';
  ownerId?: string;            // for user-imported/generated-for-user content
  title: string;
  text: string;
  wordCount: number;
  category: PassageCategory;
  topic: string;
  // real difficulty signals, not a hand-set enum:
  readability: { fleschKincaid: number; avgSentenceLen: number; rareWordPct: number };
  difficultyLevel: DifficultyLevel; // derived from readability, kept for UX
  createdAt: string;
}

interface Question {
  id: string;
  passageId: string;
  type: 'literal' | 'inference' | 'main_idea' | 'vocabulary';
  bloomLevel: 1 | 2 | 3 | 4;
  question: string;
  options?: string[];          // optional — recall questions have no options
  correctAnswer?: number;
  rationale: string;           // why the answer is right (for feedback)
}

// PERFORMANCE — instrument the actual reading, not just the clock
interface ReadingSession {
  id: string; userId: string; passageId: string;
  difficultyLevel: DifficultyLevel;
  // speed, honestly:
  wpm: number;
  effectiveWpm: number;        // wpm × comprehensionFraction  ← the hero metric
  validity: 'valid' | 'too_fast' | 'too_slow' | 'low_comprehension';
  // reading-quality telemetry:
  regressions: number;         // scroll-backs
  timeToFirstScroll: number;
  dwellMsPerScreen: number[];
  readingMode: 'scroll' | 'pacer' | 'chunk';
  // comprehension, by type:
  comprehensionScore: number;
  comprehensionByType: Record<Question['type'], number>;
  recallScore?: number;        // LLM-graded free recall
  // scoring + meta:
  adjustedScore: number; grade: string; timeTaken: number;
  createdAt: string;
}

// RETENTION — the missing half of the mission
interface KnowledgeItem {
  id: string; userId: string; sourcePassageId: string;
  prompt: string; answer: string;     // a fact/claim turned into a recall card
  // FSRS / SM-2 scheduling:
  dueAt: string; stability: number; difficulty: number;
  reps: number; lapses: number; lastReviewedAt: string | null;
}

interface ReviewEvent {
  id: string; userId: string; knowledgeItemId: string;
  rating: 1 | 2 | 3 | 4;       // again / hard / good / easy
  reviewedAt: string;
}

// HABIT + PERSONALIZATION
interface UserProfile {
  userId: string;
  ceilingWpmByCategory: Record<PassageCategory, number>; // comprehension-validated
  vocabLevel: number;
  goals: { dailySessions: number; focus: 'speed' | 'comprehension' | 'retention' };
}

// PRECOMPUTED for fast dashboard reads
interface UserStatsRollup {
  userId: string; updatedAt: string;
  streak: number; totalSessions: number;
  avgEffectiveWpm: number; avgComprehension: number;
  retentionRate: number;       // % of due reviews answered correctly
  weekly: { effectiveWpm: number[]; comprehension: number[] };
}
```

Key shifts: difficulty becomes **derived from readability** (so generated/imported content slots in
automatically), the session captures **reading quality**, and two whole new collections
(`KnowledgeItem`, `ReviewEvent`) finally implement retention.

---

## 7. Feature Roadmap

### 7.1 Short-term — MVP credibility (next 2–4 weeks)

These make the product *honest and not-empty*. Do them before anything else.

- **Fix the speed metric.** Comprehension-gated **Effective WPM** as the hero number; validity flags;
  sanity floors/ceilings; stop celebrating implausible sessions. (Directly fixes your 2376 wpm bug.)
- **Capture reading telemetry** (scroll-backs, dwell, time-to-first-scroll) in `ReadingScreen`.
- **Reposition copy** across onboarding/home/results from "faster" to "better + remember."
- **Add a delayed re-test** even before full SRS: re-ask one question from a passage read 2–3 days
  ago at the start of a session. Instant taste of retention.
- **Onboarding calibration:** a 2-minute baseline read to set the user's starting level honestly.
- **Polish the streak/goal loop you just fixed** (timezone fixes already landed).

### 7.2 Mid-term — Growth (1–3 months)

- **AI content generation** (passages + typed questions) → breaks the 12-passage wall. *Unlocks
  everything.*
- **Active-recall scoring** (free-text summary graded by LLM).
- **Spaced-repetition retention layer** (KnowledgeItems + FSRS + in-session reviews).
- **Reading analytics that mean something:** Effective WPM trend, comprehension-by-type, retention
  rate, "your speed ceiling for technical text."
- **Adaptive difficulty on real readability**, not a 3-value enum across 12 items.

### 7.3 Long-term — Vision (3–12 months)

- **Bring-Your-Own-Content:** paste a URL / upload a PDF / share from any app → ReadFlow cleans it,
  scores readability, generates questions, and turns *your real reading* into trained, retained
  knowledge. **This is the product people will pay for and tell others about.**
- **AI reading coach:** weekly narrative insight + a personalized training plan.
- **Professional development:** "read and retain your industry" tracks; onboarding-doc comprehension
  for new hires.
- **Education:** teacher dashboards, assigned reading, class comprehension analytics, differentiated
  difficulty per student.
- **Enterprise L&D / compliance:** verify employees actually read-and-understood policies (audit
  trail of comprehension, not just an "I agree" checkbox) — a genuinely monetizable wedge.

---

## 8. AI Feature Layer (≥10 concrete features)

All of these are buildable on your stack (Firebase Cloud Functions + Claude API with prompt caching).
Ordered roughly by leverage.

1. **On-demand passage generation** — generate unlimited passages at a target readability
   (Flesch-Kincaid), topic, and length. Cache in Firestore. *Kills the content wall.*
2. **Dynamic question generation** — fresh, typed (literal/inference/main-idea/vocab) questions with
   answer rationales for every passage and every attempt. *Kills MCQ memorization.*
3. **Free-recall scoring** — user writes what they remember; the LLM grades completeness & accuracy
   against the source. *The single biggest learning-science upgrade (generation + testing effect).*
4. **Comprehension-validated speed** — LLM/heuristic gate that decides whether a session's speed is
   "real" given comprehension, producing honest Effective WPM. *Fixes the core metric.*
5. **Knowledge extraction → spaced repetition** — auto-distill 2–3 atomic facts per passage into
   review cards scheduled by FSRS. *Implements the missing retention mission.*
6. **Bring-Your-Own-Content ingestion** — clean a URL/PDF/pasted text, compute readability, generate
   questions and knowledge items. *The killer differentiator.*
7. **AI reading coach (weekly insight)** — narrative trends + one concrete drill from the user's own
   history ("comprehension drops above 250 wpm on science — slow down on technical text").
8. **Adaptive difficulty via readability targeting** — generate/select content to keep the user at
   ~80% comprehension (desirable difficulty), per category.
9. **Personalized vocabulary trainer** — flag above-level words per user, drill them with spaced
   repetition (vocabulary is the real lever on reading speed-with-comprehension).
10. **Inference & critical-reading prompts** — generate and grade open-ended "what did the author
    assume / what's the counterargument" exercises (moves users up Bloom's taxonomy).
11. **AI-paced chunk/RSVP trainer** — render any text as a guided pacer at a target wpm, auto-tuned
    to the user's comprehension feedback (honest version of the speed-drill).
12. **Auto difficulty-tagging of any text** — so imported/generated content flows into the adaptive
    engine without manual labeling.

**Cost/architecture notes:** never ship the Anthropic key in the Expo bundle — proxy through Cloud
Functions. Use **prompt caching** on passage text (cheap repeated question-gen/recall-grading), and
**pre-generate + cache** a buffer of passages per user so the experience stays instant and offline-
tolerant. Cap per-user generation to control spend (also a natural free/paid boundary).

---

## 9. UX & Habit Formation Analysis

**What earns the daily return today:** streak + daily goal + motivational messaging + a fast,
pleasant session. The bones are good — the session screen is genuinely nice.

**Why users will quit (in likely order):**
1. **They run out of content in ~2 weeks.** Fatal, and purely a supply problem AI fixes.
2. **They stop trusting the number.** Once a user notices they can scroll-to-bottom for an "S," the
   whole thing feels like a toy. Trust, once lost in a measurement product, doesn't come back.
3. **No felt progress in what matters.** "My wpm went up" rings hollow if comprehension/retention
   isn't visibly improving. Vanity metrics churn.
4. **Streak loss → abandonment.** Loss-aversion cuts both ways; one missed day and many users quit.

**Habit-loop upgrades:**
- **Reframe the progress metric** to Effective WPM + **"knowledge banked / retained"** — progress in
  *remembering* is more motivating and more honest than a speed counter.
- **Streak insurance:** streak freezes / repair (Duolingo's most retention-positive mechanic).
- **Variable reward:** vary passage topics, surprise "you remembered this from 5 days ago!" moments.
- **A weekly review ritual:** a slightly longer Sunday session that reviews the week's knowledge
  items — gives the streak a *meaningful* payoff, not just a number.
- **Notifications with substance** (you already have `notifications.ts`): "3 ideas are due for a
  10-second review" beats "don't lose your streak."
- **Social/optional:** shared reading challenges, leaderboards on *Effective* WPM (not raw), book
  clubs around imported content — later, and only on honest metrics.

---

## 10. Monetization Opportunities

The current feature set cannot sustain a subscription — free web tools test reading speed. Value
(and willingness-to-pay) appears the moment you add **AI generation, BYO content, and retention.**

- **Free:** a few AI-generated passages/day, basic stats, streak. Enough to form the habit.
- **Pro (~$8–12/mo):** unlimited generated passages, **bring-your-own-content (URL/PDF)**,
  active-recall scoring, spaced-repetition retention, advanced analytics, AI coach. *This bundle is
  worth paying for; speed-only is not.*
- **Education (per-seat / school):** teacher dashboards, assigned reading, class analytics,
  per-student difficulty. Large, budgeted market; reading proficiency is a core K-12 metric.
- **Enterprise L&D / compliance:** verified read-and-understood for policies, onboarding docs,
  certifications — comprehension audit trail instead of a checkbox. Niche but high-ACV wedge.

**Startup-scale potential:** *Speed-reading app* — no (commodity, low trust, no moat). *Reading-and-
retention platform with BYO content + AI* — **yes**, plausibly. The moat is the accumulated,
personalized knowledge graph per user (their imported content + what they've retained), which is
sticky in the way Readwise is sticky.

---

## 11. Risks & Failure Points

| # | Risk | Severity | Mitigation |
|---|---|---|---|
| 1 | **Invalid core metric** (scroll-speed ≠ reading) | 🔴 Critical | Effective WPM + validity gating + telemetry — *now* |
| 2 | **Speed-reading myth** undermines credibility | 🔴 Critical | Reposition to comprehension/retention; tell the truth about speed |
| 3 | **12-passage content wall** | 🔴 Critical | AI passage + question generation |
| 4 | **MCQ memorization on re-read** | 🟠 High | Generated fresh questions; free-recall |
| 5 | **Retention promised, not built** | 🟠 High | KnowledgeItems + FSRS review layer |
| 6 | **API keys / AI cost** if done naively | 🟠 High | Cloud Functions proxy, prompt caching, per-user caps |
| 7 | **Commodity category, low differentiation** | 🟡 Med | BYO content + retention as the wedge |
| 8 | **Streak-loss churn** | 🟡 Med | Streak repair, meaningful weekly payoff |
| 9 | **Client-side scoring spoofable** once paid | 🟡 Med | Server-side validation of sessions |
| 10 | **Stats query cost at scale** | 🟢 Low | Precomputed rollups |

**What would actually kill it:** shipping harder on speed (doubling down on risk #2) while the
content wall (#3) and the broken metric (#1) quietly destroy trust and retention. The failure mode
is not dramatic — it's a beautifully designed app that everyone tries once and no one keeps.

---

## 12. CTO-Level Recommendations (prioritized)

**P0 — This sprint (credibility & honesty):**
1. Replace the hero metric with **Effective WPM**; add validity gating so a 2376 wpm / 25% session
   is surfaced as *"that wasn't reading"*, not graded S. (`scoring.ts`, `ResultsScreen`, Home.)
2. **Instrument the reading session** (scroll-backs, dwell, time-to-first-scroll) — prerequisite for
   everything honest. (`ReadingScreen`, session model.)
3. **Reposition the copy** away from speed-as-promise. Low effort, high trust impact.

**P1 — Next (break the walls):**
4. Stand up a **thin backend** (Firebase Cloud Functions) and move content out of the bundle.
5. **AI passage + question generation** behind it (Claude API + prompt caching). Pre-generate &
   cache per user. *This is the single highest-leverage build — it unblocks content, adaptivity,
   and freshness all at once.*
6. **Active-recall (free-text) scoring** as the primary retrieval event.

**P2 — Then (the moat):**
7. **Retention layer**: KnowledgeItems + FSRS + in-session spaced reviews. This is the half of the
   mission that's currently missing and the clearest path to paid value.
8. **Bring-Your-Own-Content** (URL/PDF/paste). The feature that makes ReadFlow indispensable and
   word-of-mouth-worthy.

**P3 — Later (scale & business):**
9. Habit hardening (streak repair, weekly review ritual, substantive notifications).
10. Analytics rollups; then pursue Education / Enterprise once the consumer loop retains.

**The one-sentence version:** *Stop selling speed you can't measure; start building the
comprehension-and-retention loop the mission already promises, feed it with AI-generated and
user-supplied content, and let honest speed ride along as the fun part.*
```
