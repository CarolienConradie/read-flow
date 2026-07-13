# ADR 0004: Firebase over Self-Hosted Backend

**Date:** 2026-07-13

**Status:** Accepted

## Context

ReadFlow needs authentication, a document database, serverless compute for AI function calling, and optional hosting. As a solo-developer project with zero revenue, operational overhead must be minimal.

## Decision

Use **Firebase** (Firestore Auth, Firestore DB, Cloud Functions, Hosting) as the backend platform.

## Rationale

1. **Auth.** Firebase Auth provides email/password, Google Sign-In, and session management out of the box. Implementing OAuth flows securely is non-trivial; Firebase does it in ~50 lines of code.

2. **Database.** Firestore's real-time listeners, offline persistence, and security rules match ReadFlow's data model (user-owned sessions, shared passage library) well. The document model avoids the join overhead that would exist in Postgres for session → passage lookups.

3. **Serverless AI.** Cloud Functions hold the Anthropic API key server-side and expose callable endpoints. No server management, no HTTPS certs, no rate-limiting infrastructure.

4. **Cost at scale.** Firebase's Blaze plan (pay-as-you-go) means zero cost at prototype scale ($0 for auth, Firestore reads are $0.06/100k, functions $0.40/million invocations). The largest cost driver would be Cloud Functions compute for AI generation (~$0.02 per passage generation at 120s timeout).

## What We're Not Using

- **Firebase Realtime DB** — Firestore is a superset for document-oriented data.
- **Firebase Storage** — No user-uploaded content in v1.
- **Firebase Crashlytics** — Deferred to Phase 3; Sentry is preferred for its cross-platform (web + mobile) crash reporting.
- **Firebase Remote Config** — Deferred; feature flags are managed via bundle version checks.

## Consequences

- **Vendor lock-in.** Migrating off Firebase would mean rebuilding auth, database, and serverless compute. The AI service layer (Cloud Functions → Anthropic) is the most portable piece.
- **No relational queries.** Firestore's limited query capabilities (no `OR`, no `JOIN`, single-field sort order) constrain analytics queries. Precomputed rollups (ADR-0006) mitigate this.
- **Cold starts.** Cloud Functions have ~2s cold start latency. This is acceptable for AI generation (users expect a delay) but would be problematic for latency-sensitive endpoints.

## Related

- ADR-0006 (Precomputed Stats Rollups)
- `docs/BACKEND_SETUP.md`
- `functions/src/index.ts`
