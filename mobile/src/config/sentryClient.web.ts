import type { SentryClient, SeverityLevel } from './sentryTypes';

/**
 * Web Sentry loader.
 *
 * @sentry/react-native bundles to ~1.5 MB and carries native-only code
 * (RNSentry, nativeCrash) that cannot run in a browser at all. @sentry/browser
 * is a fraction of the size and is already in the tree — @sentry/react-native
 * depends on it.
 *
 * The chunk is lazy either way, so this costs nothing until a DSN is set; it
 * is what users would download on their first error once one is.
 */
export async function loadSentryClient(
  dsn: string,
  environment: string,
): Promise<SentryClient> {
  const Sentry = await import('@sentry/browser');
  Sentry.init({
    dsn,
    environment,
    tracesSampleRate: 0.2,
    attachStacktrace: true,
  });
  return {
    captureException: (e, opts) => Sentry.captureException(e, opts),
    captureMessage: (m, level?: SeverityLevel) => Sentry.captureMessage(m, level),
  };
}
