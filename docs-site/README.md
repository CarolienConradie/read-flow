# ReadFlow Docs (Nextra)

A small documentation site for the ReadFlow app. It **pulls the real design tokens** from the mobile
app (`mobile/src/constants/theme.ts`) so the documented design system never drifts from what ships.

## Run it

```bash
cd docs-site
npm install
npm run dev        # http://localhost:4000
```

`npm run dev` and `npm run build` automatically run `npm run sync:tokens` first, which copies the app's
theme into `theme.tokens.ts` (git-ignored) for the **Design tokens** page to render.

## Build / deploy

```bash
npm run build      # static-friendly Next build
npm run start      # serve the production build
```

Deploys cleanly to Vercel (root directory: `docs-site`). The `prebuild` token sync runs there too.

## Structure

```
docs-site/
├── pages/                 # MDX content (Overview, How it works, Architecture, Design tokens)
│   └── _meta.json         # sidebar order/labels
├── components/Tokens.tsx   # renders the synced tokens (colors, type, spacing, radii)
├── scripts/sync-theme.mjs  # copies mobile theme -> theme.tokens.ts (runs on predev/prebuild)
├── theme.config.tsx        # Nextra theme config
└── next.config.js
```

## Editing

- **Content:** edit the `.mdx` files in `pages/`.
- **Tokens:** don't edit `theme.tokens.ts` (generated) — edit `mobile/src/constants/theme.ts` and the
  docs pick it up on the next `dev`/`build`.
