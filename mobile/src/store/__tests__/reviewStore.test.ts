jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
}));

import { useReviewStore } from '../reviewStore';
import type { Question } from '../../types';

const USER_ID = 'test-user';

function makeQuestion(id = 'q1'): Question {
  return {
    id,
    passageId: 'p1',
    question: 'What is the main idea?',
    options: ['A', 'B', 'C', 'D'],
    correctAnswer: 0,
  };
}

beforeEach(() => {
  useReviewStore.setState({ items: {}, loaded: false, lastWeeklyReviewAt: null });
});

describe('reviewStore', () => {
  it('initializes with empty items', () => {
    expect(Object.keys(useReviewStore.getState().items)).toHaveLength(0);
  });

  it('getTotalCount returns 0 initially', () => {
    expect(useReviewStore.getState().getTotalCount()).toBe(0);
  });

  it('getDueCount returns 0 initially', () => {
    expect(useReviewStore.getState().getDueCount()).toBe(0);
  });

  it('enqueuePassage adds review items', async () => {
    await useReviewStore.getState().enqueuePassage('p1', 'Test Passage', [makeQuestion('q1'), makeQuestion('q2')], USER_ID);
    expect(useReviewStore.getState().getTotalCount()).toBe(2);
  });

  it('does not duplicate existing items on re-enqueue', async () => {
    await useReviewStore.getState().enqueuePassage('p1', 'Test', [makeQuestion('q1')], USER_ID);
    await useReviewStore.getState().enqueuePassage('p1', 'Test', [makeQuestion('q1')], USER_ID);
    expect(useReviewStore.getState().getTotalCount()).toBe(1);
  });

  it('gradeItem updates ease and interval on correct answer', async () => {
    await useReviewStore.getState().enqueuePassage('p1', 'Test', [makeQuestion('q1')], USER_ID);
    await useReviewStore.getState().gradeItem('q1', true, USER_ID);
    const item = useReviewStore.getState().items['q1'];
    expect(item.repetitions).toBe(1);
    expect(item.interval).toBe(1);
    expect(item.ease).toBe(2.6);
  });

  it('gradeItem resets repetitions on wrong answer', async () => {
    await useReviewStore.getState().enqueuePassage('p1', 'Test', [makeQuestion('q1')], USER_ID);
    await useReviewStore.getState().gradeItem('q1', false, USER_ID);
    const item = useReviewStore.getState().items['q1'];
    expect(item.repetitions).toBe(0);
    expect(item.lapses).toBe(1);
    expect(item.ease).toBe(2.3);
  });
});
