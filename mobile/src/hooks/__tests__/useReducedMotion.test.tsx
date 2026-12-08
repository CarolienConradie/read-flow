import { durationFor } from '../useReducedMotion';

describe('durationFor', () => {
  it('keeps the requested duration when motion is allowed', () => {
    expect(durationFor(false, 500)).toBe(500);
  });

  it('collapses to an instant change when motion is reduced', () => {
    expect(durationFor(true, 500)).toBe(0);
    expect(durationFor(true, 0)).toBe(0);
  });

  it('still reaches the end state rather than cancelling it', () => {
    // 0 means "jump there", not "do not animate at all" — the distinction
    // matters because several screens only become visible via a fade-in.
    expect(durationFor(true, 300)).toBe(0);
  });
});
