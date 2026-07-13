# ADR 0005: TypeScript Monorepo Structure

**Date:** 2026-07-13

**Status:** Proposed

## Context

ReadFlow's codebase has three distinct runtime environments:
- **Mobile app** (React Native / Expo)
- **Cloud Functions** (Node.js)
- **Documentation site** (Next.js)

Each environment has its own TypeScript config, dependencies, and build pipeline. Shared types (Passage, Question, ReadingSession, etc.) are currently duplicated or imported across boundaries.

## Decision

Adopt **Turborepo** to manage the monorepo with shared TypeScript types in a `packages/shared/` workspace.

## Proposed Structure

```
readflow-app/
├── packages/
│   └── shared/              # Shared TypeScript types and utilities
│       ├── src/
│       │   └── types.ts     # Passage, Question, ReadingSession, etc.
│       └── package.json
├── apps/
│   ├── mobile/              # Expo app (existing)
│   ├── functions/           # Cloud Functions (existing)
│   └── docs-site/           # Documentation (existing)
├── turbo.json               # Turborepo pipeline config
├── package.json             # Root workspace config
└── tsconfig.base.json       # Shared TS config
```

## Rationale

1. **Single source of truth for types.** Currently `types/index.ts` defines types for the mobile app. The functions backend has its own inline types (`Difficulty`). A shared package ensures the frontend and backend agree on data shapes.

2. **Incremental adoption.** Turborepo works with existing npm workspaces. The mobile app, functions, and docs-site keep their own `package.json` and build scripts. The shared package is added as a dependency.

3. **Build caching.** Turborepo caches build outputs across CI runs, reducing deploy times.

4. **No runtime complexity.** The shared package is pure TypeScript types and simple utility functions — no React Native or Node.js dependencies. It compiles to a single `dist/index.js`.

## Current State

As of Phase 2, the monorepo is not yet set up. Types are defined in `mobile/src/types/index.ts` and referenced from `functions/src/index.ts` via manual duplication. The Turborepo migration is planned for Phase 3.

## Consequences

- **Migration effort.** Extracting shared types requires updating import paths across the mobile app and functions.
- **Build tooling.** Turborepo requires Node.js 18+ and `npm workspaces`. The existing npm workspaces setup in the root `package.json` is a starting point.
- **Versioning.** The shared package uses `"*"` workspace protocol so it always stays in sync with the monorepo.

## Related

- ADR-0001 (Zustand over Redux)
- `mobile/src/types/index.ts`
- `functions/src/index.ts`
