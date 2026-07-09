// Lightweight logger. In dev, prints to console. In production, swallows debug/info
// but keeps warn/error visible so crash reporters (Sentry, Firebase Crashlytics)
// can pick them up if wired in later.

type Level = 'debug' | 'info' | 'warn' | 'error';

const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

function log(level: Level, ...args: unknown[]) {
  if (level === 'debug' || level === 'info') {
    if (!isDev) return;
  }
  const fn = console[level] ?? console.log;
  fn(...args);
}

export const logger = {
  debug: (...args: unknown[]) => log('debug', ...args),
  info: (...args: unknown[]) => log('info', ...args),
  warn: (...args: unknown[]) => log('warn', ...args),
  error: (...args: unknown[]) => log('error', ...args),
};
