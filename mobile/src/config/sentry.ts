const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;
const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

type SeverityLevel = 'fatal' | 'error' | 'warning' | 'log' | 'info' | 'debug';

type SentryClient = {
  captureException: (e: unknown, opts?: { extra?: Record<string, unknown> }) => void;
  captureMessage: (m: string, level?: SeverityLevel) => void;
};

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
    const Sentry = await import('@sentry/react-native');
    Sentry.init({
      dsn: SENTRY_DSN,
      environment: 'production',
      tracesSampleRate: 0.2,
      enableAutoPerformanceTracing: true,
      attachStacktrace: true,
    });
    sentry = {
      captureException: (e, opts) => Sentry.captureException(e, opts),
      captureMessage: (m, level) => Sentry.captureMessage(m, level),
    };
  } catch {
    // Sentry native module not available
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
