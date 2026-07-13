const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;
const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

type SentryClient = {
  captureException: (e: unknown, opts?: { extra?: Record<string, unknown> }) => void;
  captureMessage: (m: string, l?: { level: string }) => void;
};

let sentry: SentryClient | null = null;

export async function initSentry(): Promise<void> {
  if (isDev || !SENTRY_DSN) return;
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
      captureMessage: (m, l) => Sentry.captureMessage(m, l),
    };
  } catch {
    // Sentry native module not available
  }
}

export function captureError(error: unknown, context?: Record<string, unknown>) {
  if (sentry) {
    sentry.captureException(error, { extra: context });
  } else if (isDev) {
    console.error('[sentry]', error, context);
  }
}

export function captureMessage(message: string, level: string = 'warning') {
  if (sentry) {
    sentry.captureMessage(message, { level });
  }
}
