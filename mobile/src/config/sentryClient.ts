import type { SentryClient, SeverityLevel } from './sentryTypes';

/**
 * Native (iOS/Android) Sentry loader.
 *
 * Metro resolves `.web.ts` ahead of this file when bundling for web, so the
 * browser never pulls @sentry/react-native — see sentryClient.web.ts.
 */
export async function loadSentryClient(
  dsn: string,
  environment: string,
): Promise<SentryClient> {
  const Sentry = await import('@sentry/react-native');
  Sentry.init({
    dsn,
    environment,
    tracesSampleRate: 0.2,
    enableAutoPerformanceTracing: true,
    attachStacktrace: true,
  });
  return {
    captureException: (e, opts) => Sentry.captureException(e, opts),
    captureMessage: (m, level?: SeverityLevel) => Sentry.captureMessage(m, level),
  };
}
