jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../config/firebase', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(() => ({})),
  getDocs: jest.fn(() => Promise.resolve({ empty: true })),
}));

import { getBundledLibrary } from '../passageService';

describe('getBundledLibrary', () => {
  it('returns passages and questionsByPassage', () => {
    const library = getBundledLibrary();
    expect(library.passages).toBeDefined();
    expect(library.questionsByPassage).toBeDefined();
  });

  it('returns at least one passage', () => {
    const library = getBundledLibrary();
    expect(library.passages.length).toBeGreaterThan(0);
  });

  it('each passage has required fields', () => {
    const library = getBundledLibrary();
    library.passages.forEach(p => {
      expect(p.id).toBeDefined();
      expect(p.title).toBeDefined();
      expect(p.text).toBeDefined();
      expect(p.wordCount).toBeGreaterThan(0);
      expect(['beginner', 'intermediate', 'advanced']).toContain(p.difficultyLevel);
    });
  });

  it('questions are grouped by passageId', () => {
    const library = getBundledLibrary();
    for (const [passageId, questions] of Object.entries(library.questionsByPassage)) {
      questions.forEach(q => expect(q.passageId).toBe(passageId));
    }
  });
});
