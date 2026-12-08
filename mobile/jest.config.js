const expoPreset = require('jest-expo/jest-preset');

// ── Why this file exists ─────────────────────────────────────────────────────
// Screens reach firebase/auth through src/store, and getting that to load under
// Jest needs two fixes that a `jest` block in package.json cannot express
// safely. screenImport.smoke.test.ts guards both.

// 1. jest-expo's Babel transform key is /\.[jt]sx?$/, which does not match
//    `.mjs`. @firebase/util's ESM build imports ./postinstall.mjs, so that file
//    reached the runtime untransformed and threw "Unexpected token 'export'".
//    Broaden the key to cover .mjs and .cjs, keeping jest-expo's transformer
//    and its options.
const BABEL_KEY = '\\.[jt]sx?$';
const WIDER_BABEL_KEY = '\\.[cm]?[jt]sx?$';

if (!(BABEL_KEY in expoPreset.transform)) {
  throw new Error(
    `jest.config.js: jest-expo no longer defines a ${BABEL_KEY} transform. ` +
      `Got: ${Object.keys(expoPreset.transform).join(', ')}`,
  );
}

const transform = Object.fromEntries(
  Object.entries(expoPreset.transform).map(([pattern, transformer]) => [
    pattern === BABEL_KEY ? WIDER_BABEL_KEY : pattern,
    transformer,
  ]),
);

// 2. Packages shipping ESM that must go through Babel. jest-expo already allows
//    react-native, @react-native, expo, @expo and @sentry/react-native, and its
//    list is prefix-matched — so react-native-svg, react-native-screens,
//    react-native-safe-area-context and @react-native-async-storage are already
//    covered and must not be re-listed.
//
//    firebase/@firebase are needed because @firebase/util declares no
//    `react-native` export condition, so resolution falls through to its ESM
//    build (dist/index.esm.js).
const EXTRA_ESM_PACKAGES = ['zustand', 'react-hook-form', 'firebase', '@firebase'];

// Extend jest-expo's allowlist rather than replacing it — hand-maintaining the
// full list silently drops packages whenever jest-expo adds one. The previous
// package.json override also had its trailing slash OUTSIDE the negative
// lookahead, so the pattern matched no path at all and the setting did the
// opposite of what it appeared to do.
const [expoIgnore, ...restIgnore] = expoPreset.transformIgnorePatterns;
const extendedIgnore = expoIgnore.replace(/\)\)$/, `|${EXTRA_ESM_PACKAGES.join('|')}))`);

if (extendedIgnore === expoIgnore) {
  throw new Error(
    "jest.config.js: could not extend jest-expo's transformIgnorePatterns — " +
      `its shape changed. Got: ${expoIgnore}`,
  );
}

module.exports = {
  ...expoPreset,
  transform,
  transformIgnorePatterns: [extendedIgnore, ...restIgnore],
  testPathIgnorePatterns: ['e2e/'],
  moduleNameMapper: {
    '@/(.*)': '<rootDir>/src/$1',
  },

  // Without this, Jest only counts files some test already imports, so files
  // with no tests at all are excluded from the denominator and the reported
  // figure flatters itself — it read 59% while true coverage was 29%.
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/__tests__/**',
    '!src/**/*.d.ts',
    // Presentational-only: a theme map, static copy and the dev-only gallery.
    '!src/constants/theme.ts',
    '!src/screens/ComponentGallery.tsx',
  ],

  // A ratchet, not a target — set just below the measured figures so it fails
  // on regression rather than on noise. Raise it as coverage improves.
  // Measured 2026-10-06: 34.65-34.8 stmts / 24.3 branches / 31.4 funcs / ~34.9
  // lines. Figures vary slightly between runs, so leave a point of headroom.
  // NOTE: only `npm run test:coverage` enforces this; CI runs plain `npm test`.
  coverageThreshold: {
    global: {
      statements: 33,
      branches: 23,
      functions: 30,
      lines: 33,
    },
  },
};
