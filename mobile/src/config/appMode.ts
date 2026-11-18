/**
 * Which build this is, decided when the bundle is built rather than at run time.
 *
 * ReadFlow ships as two web builds from one codebase:
 *
 *   - The app (reading-flow-c6ae4.web.app): Firebase Auth + Firestore, for the
 *     owner and people they invite. There is no open sign-up.
 *   - The public demo (`npm run build:demo`, EXPO_PUBLIC_DEMO=1): no account,
 *     no Firebase and no Cloud Functions. It opens straight into a seeded
 *     reader and keeps anything the visitor does in this browser only.
 *
 * Expo inlines `process.env.EXPO_PUBLIC_*` when it builds the bundle, and only
 * for that exact spelling. Read the variable through a destructure or an alias
 * and the demo build would silently ship as the app.
 */
export const IS_DEMO_BUILD = process.env.EXPO_PUBLIC_DEMO === '1';

/** The strip pinned to the top of every screen in the demo build. */
export const DEMO_BANNER_TEXT = 'Demo — nothing here is saved to an account.';

/** Shown on the login screen where the app used to offer sign-up. */
export const INVITE_ONLY_MESSAGE =
  'ReadFlow is invite-only, so there is no sign-up. If you have been invited, sign in with that account.';

/** Shown in place of each feature that calls the AI Cloud Functions. */
export const AI_OFF_IN_DEMO_MESSAGE =
  'AI features are off in the demo. They run on Cloud Functions that only the full app calls.';
