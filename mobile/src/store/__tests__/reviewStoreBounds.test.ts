jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../utils/logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

import { useReviewStore, MAX_REVIEW_ITEMS } from '../reviewStore';
import type { Question } from '../../types';

const USER = 'u1';

const questions = (prefix: string, n: number): Question[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `${prefix}_q${i}`,
    passageId: prefix,
    question: `q${i}?`,
    options: ['A', 'B', 'C', 'D'],
    correctAnswer: 0,
  }));

beforeEach(() => {
  useReviewStore.setState({ items: {}, loaded: true, lastWeeklyReviewAt: null });
});

// RF-27: `items` only ever grew. enqueuePassage never evicted and nothing
// deleted, while AI-generated passages mint fresh question ids every time
// (`ai_${Date.now()}_q${i}`) — so a regular user of that feature accumulates
// review cards without limit, in a single JSON blob rewritten on every answer.
describe('review store is bounded', () => {
  it('keeps every card while under the cap', async () => {
    await useReviewStore.getState().enqueuePassage('p1', 'P1', questions('p1', 10), USER);
    expect(useReviewStore.getState().getTotalCount()).toBe(10);
  });

  it('never exceeds the cap however much is enqueued', async () => {
    for (let b = 0; b < 12; b++) {
      await useReviewStore
        .getState()
        .enqueuePassage(`p${b}`, `P${b}`, questions(`p${b}`, 60), USER);
    }
    expect(useReviewStore.getState().getTotalCount()).toBeLessThanOrEqual(MAX_REVIEW_ITEMS);
  });

  it('evicts the cards that have been learned rather than the new ones', async () => {
    // Fill past the cap, then mark an early batch as well-learned.
    await useReviewStore.getState().enqueuePassage('old', 'Old', questions('old', 40), USER);

    const learned = { ...useReviewStore.getState().items };
    for (const id of Object.keys(learned)) {
      learned[id] = { ...learned[id], repetitions: 9, interval: 180, lapses: 0 };
    }
    useReviewStore.setState({ items: learned });

    for (let b = 0; b < 12; b++) {
      await useReviewStore
        .getState()
        .enqueuePassage(`new${b}`, `New${b}`, questions(`new${b}`, 60), USER);
    }

    const remaining = Object.keys(useReviewStore.getState().items);
    const survivingOld = remaining.filter((id) => id.startsWith('old_')).length;
    const survivingNew = remaining.filter((id) => id.startsWith('new')).length;

    expect(survivingNew).toBeGreaterThan(survivingOld);
    expect(remaining.length).toBeLessThanOrEqual(MAX_REVIEW_ITEMS);
  });

  it('re-reading a passage still does not reset existing progress', async () => {
    await useReviewStore.getState().enqueuePassage('p1', 'P1', questions('p1', 3), USER);
    const before = { ...useReviewStore.getState().items };
    const id = Object.keys(before)[0];
    useReviewStore.setState({
      items: { ...before, [id]: { ...before[id], repetitions: 5, interval: 42 } },
    });

    await useReviewStore.getState().enqueuePassage('p1', 'P1', questions('p1', 3), USER);

    expect(useReviewStore.getState().items[id].repetitions).toBe(5);
    expect(useReviewStore.getState().items[id].interval).toBe(42);
  });
});

describe('weekly selection is ordered', () => {
  it('picks the most-due cards rather than whatever the object happened to hold first', async () => {
    await useReviewStore.getState().enqueuePassage('p1', 'P1', questions('p1', 40), USER);

    // Spread the due dates: insertion order and due order deliberately differ.
    const items = { ...useReviewStore.getState().items };
    const ids = Object.keys(items);
    ids.forEach((id, i) => {
      const daysOut = ids.length - i; // later-inserted cards are due sooner
      items[id] = { ...items[id], due: `2026-10-${String(1 + (daysOut % 28)).padStart(2, '0')}` };
    });
    useReviewStore.setState({ items });

    const weekly = useReviewStore.getState().getWeeklyItems();
    const dues = weekly.map((w) => w.due);
    expect(dues).toEqual([...dues].sort());
  });
});
