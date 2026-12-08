import { isBetterGrade, bestGradeOf, GRADE_ORDER } from '../scoring';

// RF-05: grades are S A B C D F, where S is best. Comparing them as strings
// orders them alphabetically — 'A'(65) < 'S'(83) — so an A looked "better"
// than an S and silently overwrote a user's best grade with a worse one.

describe('GRADE_ORDER', () => {
  it('runs best to worst', () => {
    expect(GRADE_ORDER).toEqual(['S', 'A', 'B', 'C', 'D', 'F']);
  });
});

describe('isBetterGrade', () => {
  it('ranks S above A — the case string comparison got backwards', () => {
    expect(isBetterGrade('S', 'A')).toBe(true);
    expect(isBetterGrade('A', 'S')).toBe(false);
  });

  it('ranks each grade above the next one down', () => {
    for (let i = 0; i < GRADE_ORDER.length - 1; i++) {
      expect(isBetterGrade(GRADE_ORDER[i], GRADE_ORDER[i + 1])).toBe(true);
      expect(isBetterGrade(GRADE_ORDER[i + 1], GRADE_ORDER[i])).toBe(false);
    }
  });

  it('is not better than itself', () => {
    for (const g of GRADE_ORDER) expect(isBetterGrade(g, g)).toBe(false);
  });

  it('treats the placeholder as worse than any real grade', () => {
    for (const g of GRADE_ORDER) expect(isBetterGrade(g, '—')).toBe(true);
    expect(isBetterGrade('—', 'F')).toBe(false);
  });

  it('treats an unknown grade as worse than any real grade', () => {
    expect(isBetterGrade('F', 'not-a-grade')).toBe(true);
    expect(isBetterGrade('not-a-grade', 'F')).toBe(false);
  });
});

describe('bestGradeOf', () => {
  it('keeps S when a later session scores A — the regression RF-05 caused', () => {
    expect(bestGradeOf('S', 'A')).toBe('S');
  });

  it('adopts the first real grade over the placeholder', () => {
    expect(bestGradeOf('—', 'C')).toBe('C');
  });

  it('upgrades when the new grade is better', () => {
    expect(bestGradeOf('C', 'A')).toBe('A');
    expect(bestGradeOf('F', 'S')).toBe('S');
  });

  it('holds when the new grade is worse', () => {
    expect(bestGradeOf('A', 'F')).toBe('A');
    expect(bestGradeOf('S', 'F')).toBe('S');
  });

  it('holds on a tie', () => {
    expect(bestGradeOf('B', 'B')).toBe('B');
  });

  it('survives a full descending run without regressing', () => {
    let best = '—';
    for (const g of ['S', 'A', 'B', 'C', 'D', 'F']) best = bestGradeOf(best, g);
    expect(best).toBe('S');
  });
});
