import { logger } from '../../utils/logger';

// RF-08: these paths used to swallow failures with a bare `catch {}`, so a
// 100%-failing feature produced no console output and nothing for Sentry to
// forward. The user saw "Please try again"; monitoring saw silence.

jest.mock('../../utils/logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
}));

const mockGetDocs = jest.fn();
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(() => ({})),
  getDocs: (...a: unknown[]) => mockGetDocs(...a),
}));
jest.mock('../../config/firebase', () => ({ db: {} }));

import { loadPassages } from '../passageService';

describe('passage loading reports why it fell back', () => {
  beforeEach(() => jest.clearAllMocks());

  it('logs when Firestore is unreachable instead of failing silently', async () => {
    mockGetDocs.mockRejectedValue(new Error('FAILED_PRECONDITION: index required'));

    const lib = await loadPassages();

    // Still degrades gracefully to the bundled content...
    expect(lib.passages.length).toBeGreaterThan(0);
    // ...but no longer does so invisibly.
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('Firestore load failed'),
      expect.any(Error),
    );
  });

  it('does not log a warning when Firestore succeeds', async () => {
    mockGetDocs.mockResolvedValue({ empty: true, docs: [] });

    await loadPassages();

    expect(logger.warn).not.toHaveBeenCalledWith(
      expect.stringContaining('Firestore load failed'),
      expect.anything(),
    );
  });
});
