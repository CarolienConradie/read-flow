# ReadFlow Backend Setup (Phase 3)

This is the runbook to stand up the backend that was **scaffolded** in Phase 3. Nothing here
costs money or runs until *you* do these steps — the app already works without it (it falls back
to the bundled passages).

## What Phase 3 added

| Piece | Path | Status |
|---|---|---|
| Content loads from Firestore (cache + bundled fallback) | `mobile/src/services/passageService.ts` | ✅ live in app |
| Cloud Functions project (holds the Anthropic key) | `functions/` | ⏳ needs deploy |
| `generatePassage` + `health` callables | `functions/src/index.ts` | ⏳ needs deploy |
| Firestore security rules | `firestore.rules` | ⏳ needs deploy |
| Passage seed script | `scripts/seed-passages.ts` | ⏳ needs to run once |

> ⚠️ **The app runs fine today without any of this** — it uses the bundled passages until the
> Firestore `passages` collection is seeded. These steps light up the Firestore-backed library and
> the Claude pipeline that Phase 4 builds on.

---

## Prerequisites

1. **Firebase CLI** (not currently installed):
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
2. **Blaze (pay-as-you-go) plan** — Cloud Functions require it. Enable at
   *Firebase Console → your project → ⚙️ → Usage and billing → Modify plan*.
   (Generous free tier; you only pay for Claude usage + function invocations beyond it.)
3. **An Anthropic API key** — from <https://console.anthropic.com>.

---

## Step 1 — Link the Firebase project

Replace the placeholder in `.firebaserc`, or just run:
```bash
firebase use --add        # pick your project, alias it "default"
```

## Step 2 — Deploy Firestore security rules

Locks the `passages`/`questions` library to read-only for clients (only the backend can write):
```bash
firebase deploy --only firestore:rules
```

## Step 3 — Deploy the Cloud Functions

```bash
cd functions
npm install
# Ensure the structured-output SDK is current:
npm install @anthropic-ai/sdk@latest

# Store the Anthropic key in Secret Manager (paste the key when prompted):
firebase functions:secrets:set ANTHROPIC_API_KEY

npm run deploy            # builds (tsc) + deploys
```

Verify with the health check (from the app once wired, or the Functions shell):
```bash
firebase functions:shell
> health({})
# → { ok: true, model: 'claude-opus-4-8', secretConfigured: true, ... }
```

## Step 4 — Seed the passage library

Download a service account key (*Console → ⚙️ → Service accounts → Generate new private key*),
save it as `scripts/serviceAccount.json` (already git-ignored), then:
```bash
cd scripts
npm install
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json npx ts-node seed-passages.ts
# → ✓ Seeded 12 passages and 48 questions.
```

## Step 5 — Verify in the app

Open the app → **Session** tab. `SessionSetupScreen` calls `loadPassages()` on mount; it now pulls
from Firestore (cached for offline). Nothing visibly changes — that's success: the content is no
longer hard-wired to the bundle.

---

## Notes

- **Model / cost:** `functions/src/index.ts` uses `claude-opus-4-8`. For high-volume generation,
  switch `MODEL` to `claude-sonnet-4-6` for lower cost/latency.
- **Prompt caching** is wired on the system prompt; it kicks in once that prefix exceeds the cache
  minimum (it will as the instructions grow in Phase 4).
- **Key safety:** the Anthropic key lives only in Secret Manager — never in the app bundle, never in
  git. `serviceAccount.json` is git-ignored; keep it that way.
- **What Phase 4 adds here:** persisting generated passages to Firestore, precise readability
  targeting, dedupe, and per-user generation caps (the free/paid boundary).
```
