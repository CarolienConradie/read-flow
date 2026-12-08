import { IS_DEMO_BUILD } from './appMode';
import { loadSentryClient } from './sentryClient';
import type { SentryClient, SeverityLevel } from './sentryTypes';

export type { SeverityLevel };

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;
const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

let sentry: SentryClient | null = null;

/** True once initSentry has a live client. Exported for diagnostics/tests. */
export function isSentryConfigured(): boolean {
  return sentry !== null;
}

export async function initSentry(): Promise<void> {
  if (isDev) return;

  if (!SENTRY_DSN) {
    // Say so once, loudly enough to notice. Without this the app looks
    // instrumented — logger.warn/error forward here on every failure — while
    // captureError is a no-op and nothing is ever reported. Silence is
    // indistinguishable from "no errors happened".
    console.warn(
      '[sentry] EXPO_PUBLIC_SENTRY_DSN is not set — crash reporting is OFF. ' +
        'Errors are logged to the console only.',
    );
    return;
  }

  try {
    // Platform-specific: @sentry/browser on web, @sentry/react-native on
    // native. Resolved by Metro, so the web bundle never carries the ~1.5 MB
    // native SDK. The public demo reports under its own environment so its
    // errors are not read as the app's.
    sentry = await loadSentryClient(SENTRY_DSN, IS_DEMO_BUILD ? 'demo' : 'production');
  } catch (err) {
    console.warn('[sentry] failed to initialise — crash reporting is OFF', err);
  }
}

export function captureError(error: unknown, context?: Record<string, unknown>) {
  if (sentry) {
    sentry.captureException(error, { extra: context });
    return;
  }
  if (isDev) {
    console.error('[sentry]', error, context);
  }
  // In production without a DSN there is deliberately nothing to do here:
  // logger.error has already written to the console, and duplicating it would
  // just double every message. initSentry warns once that reporting is off.
}

export function captureMessage(message: string, level: SeverityLevel = 'warning') {
  if (sentry) {
    sentry.captureMessage(message, level);
  }
}
