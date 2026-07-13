const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

function log(level: 'debug' | 'info' | 'warn' | 'error', ...args: unknown[]) {
  if (level === 'debug' || level === 'info') {
    if (!isDev) return;
  }
  const fn = console[level] ?? console.log;
  fn(...args);

  if (level === 'error' && !isDev) {
    try {
      import('../config/sentry').then(({ captureError }) => {
        const err = args.find((a) => a instanceof Error) ?? new Error(String(args[0]));
        captureError(err, { args: args.slice(1) });
      });
    } catch {
      // Sentry not available
    }
  }
}

export const logger = {
  debug: (...args: unknown[]) => log('debug', ...args),
  info: (...args: unknown[]) => log('info', ...args),
  warn: (...args: unknown[]) => log('warn', ...args),
  error: (...args: unknown[]) => log('error', ...args),
};
