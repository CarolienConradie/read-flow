import { calculateStreak, sessionDays } from '../streak';

// Local noon, so a UTC offset either way cannot shift the calendar day and
// make these tests depend on the machine's timezone.
const at = (date: string) => ({ createdAt: new Date(`${date}T12:00:00`).toISOString() });

const TODAY = '2026-10-06';

describe('sessionDays', () => {
  it('collapses several sessions on one day', () => {
    expect(sessionDays([at('2026-10-06'), at('2026-10-06')]).size).toBe(1);
  });

  it('ignores unparseable timestamps instead of throwing', () => {
    expect(sessionDays([{ createdAt: 'not-a-date' }, at('2026-10-06')]).size).toBe(1);
  });

  it('uses the local calendar day, not the UTC one', () => {
    // 00:30 local. Serialised to UTC this can land on the previous day; the
    // day it belongs to is the local one.
    const local = new Date('2026-10-06T00:30:00');
    const days = sessionDays([{ createdAt: local.toISOString() }]);
    expect(days.has('2026-10-06')).toBe(true);
  });
});

describe('calculateStreak', () => {
  it('is 0 with no sessions', () => {
    expect(calculateStreak([], TODAY)).toBe(0);
  });

  it('is 1 after reading today only', () => {
    expect(calculateStreak([at('2026-10-06')], TODAY)).toBe(1);
  });

  it('counts consecutive days ending today', () => {
    const s = ['2026-10-04', '2026-10-05', '2026-10-06'].map(at);
    expect(calculateStreak(s, TODAY)).toBe(3);
  });

  it('stays alive when today has no session yet but yesterday did', () => {
    const s = ['2026-10-04', '2026-10-05'].map(at);
    expect(calculateStreak(s, TODAY)).toBe(2);
  });

  it('breaks once a full day is missed', () => {
    const s = ['2026-10-03', '2026-10-04'].map(at);
    expect(calculateStreak(s, TODAY)).toBe(0);
  });

  it('counts only the run up to today, not an older longer one', () => {
    const s = ['2026-09-01', '2026-09-02', '2026-09-03', '2026-10-05', '2026-10-06'].map(at);
    expect(calculateStreak(s, TODAY)).toBe(2);
  });

  it('does not double-count two sessions on the same day', () => {
    const s = [at('2026-10-06'), at('2026-10-06'), at('2026-10-05')];
    expect(calculateStreak(s, TODAY)).toBe(2);
  });

  it('is unaffected by session order', () => {
    const s = ['2026-10-06', '2026-10-04', '2026-10-05'].map(at);
    expect(calculateStreak(s, TODAY)).toBe(3);
  });

  it('counts across a month boundary', () => {
    const s = ['2026-09-30', '2026-10-01'].map(at);
    expect(calculateStreak(s, '2026-10-01')).toBe(2);
  });

  it('ignores future-dated sessions when counting back from today', () => {
    const s = ['2026-10-06', '2026-10-07'].map(at);
    expect(calculateStreak(s, TODAY)).toBe(1);
  });
});
