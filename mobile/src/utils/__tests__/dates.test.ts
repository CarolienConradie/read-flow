import { localDateStr, addDaysStr, isDue, withinLastDays, daysElapsedAtLeast } from '../dates';

const FROZEN = '2026-07-13';

beforeAll(() => {
  jest.useFakeTimers({ now: new Date(FROZEN + 'T12:00:00') });
});

afterAll(() => {
  jest.useRealTimers();
});

describe('localDateStr', () => {
  it('returns YYYY-MM-DD for a given date', () => {
    expect(localDateStr(new Date('2026-07-13T08:00:00'))).toBe('2026-07-13');
  });

  it('returns today by default', () => {
    expect(localDateStr()).toBe(FROZEN);
  });
});

describe('addDaysStr', () => {
  it('adds days', () => {
    expect(addDaysStr('2026-07-01', 5)).toBe('2026-07-06');
  });

  it('handles negative days', () => {
    expect(addDaysStr('2026-07-10', -3)).toBe('2026-07-07');
  });

  it('crosses month boundaries', () => {
    expect(addDaysStr('2026-07-30', 5)).toBe('2026-08-04');
  });
});

describe('isDue', () => {
  it('returns true for yesterday', () => {
    expect(isDue('2026-07-12')).toBe(true);
  });

  it('returns true for today', () => {
    expect(isDue(FROZEN)).toBe(true);
  });

  it('returns false for tomorrow', () => {
    expect(isDue('2026-07-14')).toBe(false);
  });
});

describe('withinLastDays', () => {
  it('returns true for today', () => {
    expect(withinLastDays(FROZEN, 7)).toBe(true);
  });

  it('returns true for a date within the window', () => {
    expect(withinLastDays('2026-07-10', 7)).toBe(true);
  });

  it('returns false for a date outside the window', () => {
    expect(withinLastDays('2026-07-01', 7)).toBe(false);
  });
});

describe('daysElapsedAtLeast', () => {
  it('returns true for null date', () => {
    expect(daysElapsedAtLeast(null, 3)).toBe(true);
  });

  it('returns true when enough days have passed', () => {
    expect(daysElapsedAtLeast('2026-07-10', 3)).toBe(true);
  });

  it('returns false when not enough days have passed', () => {
    expect(daysElapsedAtLeast('2026-07-12', 3)).toBe(false);
  });
});
