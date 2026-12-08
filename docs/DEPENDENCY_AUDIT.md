# Dependency advisory triage

**Date:** 2026-10-08 · **Tooling:** `npm audit` + Metro source maps
**Headline:** 111 advisories reported; **7 packages actually ship to users**, none of them critical.

Re-run the analysis with:

```bash
npm audit --omit=dev --json > /tmp/audit-prod.json
npx expo export --platform web --source-maps --output-dir /tmp/rf-sm --workspace=mobile
# then cross-reference /tmp/rf-sm/**/*.map `sources` against the advisory names
```

---

## Why the raw count is misleading

`npm audit` reports 111 advisories (4 critical / 69 high / 33 moderate / 5 low).
`npm audit --omit=dev` still reports 81, because several build-time packages are
declared as runtime dependencies: `expo` pulls `@expo/cli` and `metro`, and
`docs-site` declares `next`/`nextra` as production dependencies even though that
site is not deployed anywhere.

So neither number answers the question that matters: **does the vulnerable code
reach a user?**

## Method

Built the web bundle with source maps and extracted every npm package that
contributed code to it, then intersected that set with the advisory list. This
is exact rather than inferred — a package either contributed modules to the
shipped bundle or it did not.

- **70** npm packages contribute code to the shipped bundle.
- **7** of them carry advisories.
- **74** advisory-carrying packages contribute nothing to it.

## The 7 that ship

| Package | Severity | Reachable? | Action |
|---|---|---|---|
| `firebase` / `@firebase/firestore` | high | **No** | None — see below |
| `expo` | high | Partly | Needs SDK upgrade |
| `nanoid` | high | Unlikely | Blocked, see below |
| `@react-navigation/core` | moderate | Unlikely | Blocked |
| `query-string` | moderate | Unlikely | Blocked |
| `decode-uri-component` | moderate | Unlikely | Blocked |

**`firebase` / `@firebase/firestore` — not reachable on web.** The advisory is
inherited entirely from `@grpc/grpc-js`. The Firestore *web* SDK talks over
WebChannel, not gRPC; the gRPC transport is the Node path. Confirmed from the
source map: `@grpc/grpc-js` contributes **zero** modules to the shipped bundle.
npm's suggested remedy is `firebase@9.14.0`, which is a **downgrade** from the
12.x in use and should not be applied.

**`expo` — build tooling plus two runtime packages.** The advisory aggregates
`@expo/cli`, `@expo/config`, `@expo/metro`, `@expo/metro-config` (none shipped)
with `expo-asset` and `expo-constants` (shipped). The remedy is `expo@57`, a
three-major SDK upgrade.

**`nanoid`** (`<3.3.18`): a non-secure generator can loop on a negative or zero
size. Only reachable if something calls it with an invalid size, which nothing
in this codebase does.

**`@react-navigation/core` → `query-string` → `decode-uri-component`**: one
chain. DoS via malformed percent-encoded input. In a client-side app the input
would have to come from the user's own URL or a crafted deep link.
`@react-navigation/core@7.23.0` drops `query-string` altogether, which would
remove all three — a patch-level move within the existing `^7` range.

## Why none of it could be applied

**The dependency tree cannot currently be re-resolved.** `npm ci` works, so CI
and fresh clones are fine; `npm install`, `npm update` and `npm audit fix` all
fail with ERESOLVE, and a root `overrides` block is silently ignored (npm does
not even write it to the lockfile).

The cause is a peer-dependency deadlock around React:

- Expo SDK 54 pins **react 19.1.0** exactly.
- `jest-expo@^57` (declared here) needs `@react-native/jest-preset@^0.86.3`,
  which needs **react ^19.2.3**.
- Aligning `jest-expo` to `~54` — which is the correct pairing, since jest-expo
  majors track the Expo SDK — does not help: its optional peer
  `react-server-dom-webpack` resolves to a version needing **react-dom ^19.2.8**,
  and the `~19.1.5` line needs **react ^19.1.5**. Against a hard 19.1.0 pin,
  every candidate conflicts.

So the declared `jest-expo@^57` against **Expo SDK 54** is both a version
mismatch in its own right and the thing wedging the install. It works today only
because the lockfile was resolved at a moment when it did, and `npm ci` replays
that resolution.

**This is the finding that matters more than any individual CVE: the project
cannot currently take a security update at all.**

## Recommended order

1. **Upgrade to Expo SDK 57**, which moves React off the 19.1.0 pin and unwedges
   everything else. Large, and wants its own branch — but it is the unlock, and
   it also clears the `expo` advisory.
2. Then `@react-navigation/*` within `^7`, removing three advisories at once.
3. Then `nanoid`, trivially, once overrides are honoured again.
4. Leave `firebase` alone. The advisory does not apply to the web transport and
   the suggested fix is a downgrade.
5. `next`/`nextra`/`mermaid`/`katex` in `docs-site` only matter if that site is
   ever deployed. It currently is not.

## Not assessed

Functions dependencies (`firebase-admin`, `@google-cloud/*`, `google-gax`) are
unreviewed here because the functions are not deployed. Review them before
deploying.
