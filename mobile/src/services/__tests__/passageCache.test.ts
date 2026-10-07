// RF-15: the AsyncStorage tier had no schema version, no TTL and no shape
// validation. A cached blob was trusted via `as PassageLibrary` and outranked
// the bundled content indefinitely, so one bad write stuck permanently.

const mockGetItem = jest.fn<Promise<string | null>, [string]>();
const mockSetItem = jest.fn<Promise<void>, [string, string]>(() => Promise.resolve());
const mockRemoveItem = jest.fn<Promise<void>, [string]>(() => Promise.resolve());
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: (k: string) => mockGetItem(k),
  setItem: (k: string, v: string) => mockSetItem(k, v),
  removeItem: (k: string) => mockRemoveItem(k),
}));

jest.mock('../../config/firebase', () => ({ db: {} }));

const mockGetDocs = jest.fn();
jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db: unknown, name: string) => ({ name })),
  getDocs: (...a: unknown[]) => mockGetDocs(...a),
}));

jest.mock('../../utils/logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

import { loadPassages, PASSAGE_CACHE_SCHEMA_VERSION, CACHE_MAX_AGE_MS } from '../passageService';

const passage = (id: string) => ({
  id, title: 'T', text: 'words', wordCount: 200,
  difficultyLevel: 'beginner', topic: 'x', category: 'general', estimatedMinutes: 1,
});
const question = (id: string, passageId: string) => ({
  id, passageId, question: 'q?', options: ['a', 'b', 'c', 'd'], correctAnswer: 0,
});

/** A well-formed cache envelope, as the current writer produces. */
const envelope = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    version: PASSAGE_CACHE_SCHEMA_VERSION,
    savedAt: Date.now(),
    library: {
      passages: [passage('cached1')],
      questionsByPassage: { cached1: [question('cq1', 'cached1')] },
    },
    ...over,
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockGetDocs.mockRejectedValue(new Error('offline')); // force the cache tier
  mockGetItem.mockResolvedValue(null);
});

describe('cache tier validation', () => {
  it('uses a well-formed, current cache', async () => {
    mockGetItem.mockResolvedValue(envelope());
    const lib = await loadPassages();
    expect(lib.passages[0].id).toBe('cached1');
  });

  it('falls back to bundled content when the cache is from an older schema', async () => {
    mockGetItem.mockResolvedValue(envelope({ version: PASSAGE_CACHE_SCHEMA_VERSION - 1 }));
    const lib = await loadPassages();
    expect(lib.passages.find((p) => p.id === 'cached1')).toBeUndefined();
    expect(lib.passages.length).toBeGreaterThan(0);
  });

  it('falls back to bundled content when the cache is stale', async () => {
    mockGetItem.mockResolvedValue(envelope({ savedAt: Date.now() - CACHE_MAX_AGE_MS - 1000 }));
    const lib = await loadPassages();
    expect(lib.passages.find((p) => p.id === 'cached1')).toBeUndefined();
  });

  it('rejects a cache whose shape is wrong rather than trusting the cast', async () => {
    mockGetItem.mockResolvedValue(
      JSON.stringify({
        version: PASSAGE_CACHE_SCHEMA_VERSION,
        savedAt: Date.now(),
        library: { passages: [{ id: 'broken' }], questionsByPassage: {} },
      }),
    );
    const lib = await loadPassages();
    expect(lib.passages.find((p) => p.id === 'broken')).toBeUndefined();
  });

  it('rejects a legacy bare-library cache written before the envelope existed', async () => {
    mockGetItem.mockResolvedValue(
      JSON.stringify({ passages: [passage('legacy')], questionsByPassage: {} }),
    );
    const lib = await loadPassages();
    expect(lib.passages.find((p) => p.id === 'legacy')).toBeUndefined();
  });

  it('rejects a cache carrying passages but no questions', async () => {
    mockGetItem.mockResolvedValue(
      envelope({
        library: { passages: [passage('noq')], questionsByPassage: {} },
      }),
    );
    const lib = await loadPassages();
    expect(lib.passages.find((p) => p.id === 'noq')).toBeUndefined();
  });
});

describe('Firestore tier consistency', () => {
  const snap = (docs: { id: string; data: unknown }[]) => ({
    empty: docs.length === 0,
    docs: docs.map((d) => ({ id: d.id, data: () => d.data })),
  });

  it('does not accept passages with no matching questions', async () => {
    mockGetDocs.mockReset();
    mockGetDocs
      .mockResolvedValueOnce(snap([{ id: 'fs1', data: passage('fs1') }]))
      .mockResolvedValueOnce(snap([])); // questions collection empty — partial seed

    const lib = await loadPassages();

    // Must not serve a passage the quiz has no questions for: comprehension
    // would score 0/0 and the session would be graded as a failure.
    expect(lib.passages.find((p) => p.id === 'fs1')).toBeUndefined();
    expect(mockSetItem).not.toHaveBeenCalled();
  });

  it('accepts and caches a complete Firestore library', async () => {
    mockGetDocs.mockReset();
    mockGetDocs
      .mockResolvedValueOnce(snap([{ id: 'fs1', data: passage('fs1') }]))
      .mockResolvedValueOnce(snap([{ id: 'fq1', data: question('fq1', 'fs1') }]));

    const lib = await loadPassages();
    expect(lib.passages[0].id).toBe('fs1');
    expect(mockSetItem).toHaveBeenCalled();

    const written = JSON.parse(mockSetItem.mock.calls[0][1]);
    expect(written.version).toBe(PASSAGE_CACHE_SCHEMA_VERSION);
    expect(typeof written.savedAt).toBe('number');
  });
});
