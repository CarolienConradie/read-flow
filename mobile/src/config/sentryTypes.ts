// Shared between sentryClient.ts and sentryClient.web.ts so the two platform
// implementations cannot drift apart.

export type SeverityLevel = 'fatal' | 'error' | 'warning' | 'log' | 'info' | 'debug';

export type SentryClient = {
  captureException: (e: unknown, opts?: { extra?: Record<string, unknown> }) => void;
  captureMessage: (m: string, level?: SeverityLevel) => void;
};
