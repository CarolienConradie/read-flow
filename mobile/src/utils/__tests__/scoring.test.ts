import {
  calculateWpm,
  calculateComprehension,
  calculateEffectiveWpm,
  classifyValidity,
  isSkimSpeed,
  canCompleteReading,
  readingProgress,
  hasReachedEnd,
  countsForSpeed,
  calculateAdjustedScore,
  calculateGrade,
  getGradeColor,
  getWpmFeedback,
  getComprehensionFeedback,
  getDifficultyBonus,
  buildSessionResult,
  formatTime,
  formatTimeClock,
} from '../scoring';

describe('calculateWpm', () => {
  it('returns correct WPM', () => {
    expect(calculateWpm(500, 120)).toBe(250);
  });

  it('returns 0 when time is 0', () => {
    expect(calculateWpm(500, 0)).toBe(0);
  });

  it('returns 0 for negative time', () => {
    expect(calculateWpm(500, -1)).toBe(0);
  });
});

describe('calculateComprehension', () => {
  it('returns percentage', () => {
    expect(calculateComprehension(3, 4)).toBe(75);
  });

  it('returns 0 for zero total questions', () => {
    expect(calculateComprehension(3, 0)).toBe(0);
  });
});

describe('calculateEffectiveWpm', () => {
  it('returns weighted WPM', () => {
    expect(calculateEffectiveWpm(250, 80)).toBe(200);
  });

  it('returns 0 for zero comprehension', () => {
    expect(calculateEffectiveWpm(250, 0)).toBe(0);
  });
});

describe('classifyValidity', () => {
  it('returns too_fast for absurd WPM', () => {
    expect(classifyValidity(1300, 100)).toBe('too_fast');
  });

  it('returns too_fast for fast + low comprehension', () => {
    expect(classifyValidity(650, 30)).toBe('too_fast');
  });

  it('returns too_slow for very low WPM', () => {
    expect(classifyValidity(20, 80)).toBe('too_slow');
  });

  it('returns low_comprehension for chance-level comprehension', () => {
    expect(classifyValidity(200, 25)).toBe('low_comprehension');
  });

  it('returns valid for reasonable WPM + comprehension', () => {
    expect(classifyValidity(250, 80)).toBe('valid');
  });
});

describe('isSkimSpeed', () => {
  it('returns true above threshold', () => {
    expect(isSkimSpeed(200, 10)).toBe(true);
  });

  it('returns false below threshold', () => {
    expect(isSkimSpeed(200, 30)).toBe(false);
  });
});

describe('canCompleteReading', () => {
  it('does not allow completing before the reader reaches the end', () => {
    expect(canCompleteReading(0.949)).toBe(false);
  });

  it('allows completing at the end threshold', () => {
    expect(canCompleteReading(0.95)).toBe(true);
  });
});

describe('readingProgress', () => {
  // RF-02: a passage shorter than the viewport cannot be scrolled, so a real
  // ScrollView never emits a scroll event. Progress must still read as complete,
  // or the reader is stuck with no way to finish the session.
  it('is complete when the content fits the viewport exactly', () => {
    expect(readingProgress(900, 900, 0)).toBe(1);
  });

  it('is complete when the content is shorter than the viewport', () => {
    expect(readingProgress(800, 900, 0)).toBe(1);
  });

  it('is complete for a very short passage in a tall desktop window', () => {
    expect(readingProgress(420, 1200, 0)).toBe(1);
  });

  it('is 0 at the top of a scrollable passage', () => {
    expect(readingProgress(2000, 900, 0)).toBe(0);
  });

  it('is 0.5 halfway through a scrollable passage', () => {
    expect(readingProgress(2000, 900, 550)).toBeCloseTo(0.5);
  });

  it('is 1 at the bottom of a scrollable passage', () => {
    expect(readingProgress(2000, 900, 1100)).toBe(1);
  });

  it('clamps overscroll (rubber-banding) to 1', () => {
    expect(readingProgress(2000, 900, 1400)).toBe(1);
  });

  it('clamps negative offsets (pull-to-refresh bounce) to 0', () => {
    expect(readingProgress(2000, 900, -80)).toBe(0);
  });

  it('is 0 before the first layout pass reports a size', () => {
    expect(readingProgress(0, 0, 0)).toBe(0);
  });
});

describe('hasReachedEnd', () => {
  it('is true when the content fits the viewport', () => {
    expect(hasReachedEnd(800, 900, 0)).toBe(true);
  });

  it('is false at the top of a scrollable passage', () => {
    expect(hasReachedEnd(2000, 900, 0)).toBe(false);
  });

  it('is false just below the threshold', () => {
    expect(hasReachedEnd(2000, 900, 1100 * 0.94)).toBe(false);
  });

  it('is true at the threshold', () => {
    expect(hasReachedEnd(2000, 900, 1100 * 0.95)).toBe(true);
  });

  it('is false before the first layout pass reports a size', () => {
    expect(hasReachedEnd(0, 0, 0)).toBe(false);
  });
});

describe('countsForSpeed', () => {
  it('includes valid sessions', () => {
    expect(countsForSpeed('valid')).toBe(true);
  });

  it('includes low_comprehension sessions', () => {
    expect(countsForSpeed('low_comprehension')).toBe(true);
  });

  it('excludes too_fast sessions', () => {
    expect(countsForSpeed('too_fast')).toBe(false);
  });

  it('excludes too_slow sessions', () => {
    expect(countsForSpeed('too_slow')).toBe(false);
  });

  it('defaults to valid for undefined', () => {
    expect(countsForSpeed(undefined)).toBe(true);
  });
});

describe('calculateAdjustedScore', () => {
  it('calculates score with difficulty multiplier', () => {
    const score = calculateAdjustedScore(350, 100, 'advanced');
    expect(score).toBeGreaterThan(85);
    expect(score).toBeLessThanOrEqual(150);
  });

  it('caps at 150', () => {
    const score = calculateAdjustedScore(350, 100, 'advanced');
    expect(score).toBeLessThanOrEqual(150);
  });
});

describe('calculateGrade', () => {
  it('returns S for 110+', () => { expect(calculateGrade(110)).toBe('S'); });
  it('returns A for 85+', () => { expect(calculateGrade(85)).toBe('A'); });
  it('returns B for 70+', () => { expect(calculateGrade(70)).toBe('B'); });
  it('returns C for 55+', () => { expect(calculateGrade(55)).toBe('C'); });
  it('returns D for 40+', () => { expect(calculateGrade(40)).toBe('D'); });
  it('returns F for <40', () => { expect(calculateGrade(39)).toBe('F'); });
});

describe('getGradeColor', () => {
  it('returns correct colors', () => {
    expect(getGradeColor('S')).toBe('#7C3AED');
    expect(getGradeColor('A')).toBe('#16A34A');
    expect(getGradeColor('F')).toBe('#DC2626');
  });

  it('returns default for unknown grade', () => {
    expect(getGradeColor('Z')).toBe('#6B7280');
  });
});

describe('getWpmFeedback', () => {
  it('returns 0 WPM message', () => {
    expect(getWpmFeedback(0, 'beginner')).toContain('No speed data');
  });
});

describe('getComprehensionFeedback', () => {
  it('returns excellent for 90+', () => {
    expect(getComprehensionFeedback(95)).toContain('Excellent');
  });
});

describe('getDifficultyBonus', () => {
  it('returns correct bonus text', () => {
    expect(getDifficultyBonus('beginner')).toBe('No bonus');
    expect(getDifficultyBonus('intermediate')).toContain('+25%');
    expect(getDifficultyBonus('advanced')).toContain('+50%');
  });
});

describe('buildSessionResult', () => {
  it('builds a complete SessionResult', () => {
    const result = buildSessionResult(500, 120, 4, 5, 'intermediate');
    expect(result.wpm).toBe(250);
    expect(result.comprehensionScore).toBe(80);
    expect(result.effectiveWpm).toBe(200);
    expect(result.grade).toBe('A');
    expect(result.validity).toBe('valid');
  });
});

describe('formatTime', () => {
  it('formats seconds only', () => { expect(formatTime(45)).toBe('45s'); });
  it('formats minutes only', () => { expect(formatTime(120)).toBe('2m'); });
  it('formats minutes and seconds', () => { expect(formatTime(90)).toBe('1m 30s'); });
});

describe('formatTimeClock', () => {
  it('formats as m:ss', () => {
    expect(formatTimeClock(90)).toBe('1:30');
    expect(formatTimeClock(5)).toBe('0:05');
  });
});
