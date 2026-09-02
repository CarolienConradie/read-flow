const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

// Lazily resolved once — Metro caches the module, but this keeps the
// per-call promise-allocation off the hot path.
let sentryPromise: Promise<typeof import('../config/sentry')> | null = null;
function getSentry() {
  if (!sentryPromise) sentryPromise = import('../config/sentry');
  return sentryPromise;
}

function forwardToSentry(level: 'warn' | 'error', args: unknown[]) {
  getSentry()
    .then(({ captureError, captureMessage }) => {
      if (level === 'error') {
        const err = args.find((a) => a instanceof Error) ?? new Error(stringifyFirst(args));
        captureError(err, { args: args.slice(1) });
      } else {
        captureMessage(stringifyFirst(args), 'warning');
      }
    })
    .catch(() => {
      // Sentry module unavailable — nothing to do.
    });
}

function stringifyFirst(args: unknown[]): string {
  const first = args[0];
  if (typeof first === 'string') return first;
  if (first instanceof Error) return first.message;
  try {
    return JSON.stringify(first);
  } catch {
    return String(first);
  }
}

function log(level: 'debug' | 'info' | 'warn' | 'error', ...args: unknown[]) {
  if (level === 'debug' || level === 'info') {
    if (!isDev) return;
  }
  const fn = console[level] ?? console.log;
  fn(...args);

  if (!isDev && (level === 'warn' || level === 'error')) {
    forwardToSentry(level, args);
  }
}

export const logger = {
  debug: (...args: unknown[]) => log('debug', ...args),
  info: (...args: unknown[]) => log('info', ...args),
  warn: (...args: unknown[]) => log('warn', ...args),
  error: (...args: unknown[]) => log('error', ...args),
};
