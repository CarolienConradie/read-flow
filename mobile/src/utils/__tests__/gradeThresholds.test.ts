import {
  GRADE_THRESHOLDS,
  MAX_ADJUSTED_SCORE,
  calculateGrade,
  calculateAdjustedScore,
} from '../scoring';
import { gradeFor } from '../demoSeed';

// RF-34: demoSeed carried its own copy of the thresholds with S at 95, while
// calculateGrade uses 110 — so the demo account's grades were computed on a
// different scale from every real session.
describe('grade thresholds have one definition', () => {
  it('demoSeed grades identically to calculateGrade across the whole range', () => {
    for (let score = 0; score <= MAX_ADJUSTED_SCORE; score++) {
      expect(gradeFor(score)).toBe(calculateGrade(score));
    }
  });

  it('exposes the thresholds in descending order', () => {
    const values = GRADE_THRESHOLDS.map((t) => t.min);
    expect(values).toEqual([...values].sort((a, b) => b - a));
  });

  it('every threshold maps to its own grade', () => {
    for (const { min, grade } of GRADE_THRESHOLDS) {
      expect(calculateGrade(min)).toBe(grade);
    }
  });
});

// RF-24: the composite maxes at 100 before the difficulty multiplier, so 150 is
// the arithmetic ceiling rather than a cap that ever truncates — and S is out
// of reach below advanced. Both are intended; this pins them so a change to the
// weights or multipliers surfaces here rather than silently shifting grades.
describe('adjusted score ceiling', () => {
  const perfect = (d: 'beginner' | 'intermediate' | 'advanced') =>
    calculateAdjustedScore(10000, 100, d); // wpm far past the 350 benchmark

  it('a flawless beginner session scores exactly 100, which is an A not an S', () => {
    expect(perfect('beginner')).toBe(100);
    expect(calculateGrade(perfect('beginner'))).toBe('A');
  });

  it('a flawless intermediate session reaches S', () => {
    expect(perfect('intermediate')).toBe(125);
    expect(calculateGrade(perfect('intermediate'))).toBe('S');
  });

  it('a flawless advanced session hits the ceiling exactly', () => {
    expect(perfect('advanced')).toBe(MAX_ADJUSTED_SCORE);
    expect(calculateGrade(perfect('advanced'))).toBe('S');
  });

  it('never exceeds the ceiling at any difficulty or input', () => {
    for (const d of ['beginner', 'intermediate', 'advanced'] as const) {
      for (const wpm of [0, 175, 350, 1200, 99999]) {
        for (const comp of [0, 50, 100]) {
          expect(calculateAdjustedScore(wpm, comp, d)).toBeLessThanOrEqual(MAX_ADJUSTED_SCORE);
        }
      }
    }
  });

  it('S is unreachable on beginner by construction', () => {
    const sThreshold = GRADE_THRESHOLDS.find((t) => t.grade === 'S')!.min;
    expect(perfect('beginner')).toBeLessThan(sThreshold);
  });
});
