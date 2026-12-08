import {
  classifyValidity,
  buildSessionResult,
  MIN_WORDS_FOR_SPEED_JUDGEMENT,
  MIN_REGRESSIONS_FOR_ENGAGEMENT,
} from '../scoring';

// RF-25: buildSessionResult accepted telemetry (regressions, timeToFirstScrollMs)
// and passed it straight into the result without ever showing it to
// classifyValidity. Scroll behaviour was recorded and never used to judge
// anything. The thresholds were also absolute wpm with no word-count floor, so
// a short passage — where one-second timer granularity dominates — could be
// called a skim on noise.
//
// Every case below sits in the band the old rules called `too_fast`
// (wpm > 600 and comprehension < 50), because that is the only band where
// these signals can change the answer. Both of them only ever soften the
// call: wrongly accusing an honest reader is worse than missing a skim, and
// the comprehension quiz already catches the latter.

const LONG = { wordCount: 220 };

describe('existing behaviour is unchanged', () => {
  it('flags an absurd speed', () => {
    expect(classifyValidity(2400, 25, LONG)).toBe('too_fast');
  });

  it('flags fast-and-didn\'t-absorb', () => {
    expect(classifyValidity(700, 30, LONG)).toBe('too_fast');
  });

  it('flags a walked-away session', () => {
    expect(classifyValidity(20, 80, LONG)).toBe('too_slow');
  });

  it('flags chance-level comprehension', () => {
    expect(classifyValidity(250, 25, LONG)).toBe('low_comprehension');
  });

  it('passes an ordinary session', () => {
    expect(classifyValidity(250, 80, LONG)).toBe('valid');
  });

  it('is unchanged when no signals are supplied at all', () => {
    expect(classifyValidity(700, 40)).toBe('too_fast');
  });
});

describe('word-count floor', () => {
  const short = { wordCount: MIN_WORDS_FOR_SPEED_JUDGEMENT - 1 };

  // 700 wpm over 40 words is ~3.4s. At one-second granularity that is a tick
  // either way, so the speed figure carries no information.
  it('does not call a short passage a skim on speed', () => {
    expect(classifyValidity(700, 40, short)).not.toBe('too_fast');
  });

  it('falls through to judging it on comprehension instead', () => {
    expect(classifyValidity(700, 40, short)).toBe('valid');
    expect(classifyValidity(700, 25, short)).toBe('low_comprehension');
  });

  it('applies the usual rule once the passage is long enough', () => {
    expect(classifyValidity(700, 40, { wordCount: MIN_WORDS_FOR_SPEED_JUDGEMENT })).toBe('too_fast');
  });

  it('still flags an absurd speed regardless of length', () => {
    // 1200+ wpm on any length is a scroll-through, not a fast read.
    expect(classifyValidity(5000, 40, short)).toBe('too_fast');
  });
});

describe('scroll-backs separate "did not read" from "did not understand"', () => {
  const engaged = { ...LONG, telemetry: { regressions: MIN_REGRESSIONS_FOR_ENGAGEMENT, timeToFirstScrollMs: 4000 } };

  it('downgrades to low_comprehension when the reader demonstrably went back over the text', () => {
    expect(classifyValidity(700, 40, engaged)).toBe('low_comprehension');
  });

  it('does not rescue a session at chance-level comprehension', () => {
    expect(classifyValidity(700, 25, engaged)).toBe('too_fast');
  });

  it('does not rescue an absurd speed', () => {
    expect(classifyValidity(2400, 45, engaged)).toBe('too_fast');
  });

  it('needs more than one scroll-back', () => {
    const barely = { ...LONG, telemetry: { regressions: MIN_REGRESSIONS_FOR_ENGAGEMENT - 1, timeToFirstScrollMs: 4000 } };
    expect(classifyValidity(700, 40, barely)).toBe('too_fast');
  });
});

describe('buildSessionResult passes the signals through', () => {
  it('classifies using telemetry, not just reporting it', () => {
    // 220 words in 18s is ~733 wpm at 40% comprehension: too_fast on the old
    // rules; low_comprehension once the scroll-backs are counted.
    const r = buildSessionResult(220, 18, 2, 5, 'intermediate', {
      regressions: 4,
      timeToFirstScrollMs: 4000,
    });
    expect(r.wpm).toBeGreaterThan(600);
    expect(r.comprehensionScore).toBe(40);
    expect(r.validity).toBe('low_comprehension');
    expect(r.regressions).toBe(4);
  });

  it('classifies using the word count', () => {
    // 40 words in 4s is 600 wpm — under the floor, so not judged on speed.
    const r = buildSessionResult(40, 4, 2, 5, 'beginner');
    expect(r.validity).not.toBe('too_fast');
  });

  it('still flags a genuine scroll-to-the-end', () => {
    const r = buildSessionResult(220, 5, 1, 5, 'intermediate', {
      regressions: 0,
      timeToFirstScrollMs: 200,
    });
    expect(r.validity).toBe('too_fast');
  });
});
