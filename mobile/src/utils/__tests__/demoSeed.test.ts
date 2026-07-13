import { buildDemoSessions, DEMO_USER_ID, DEMO_EMAIL } from '../demoSeed';

describe('buildDemoSessions', () => {
  it('returns an array of sessions', () => {
    const sessions = buildDemoSessions();
    expect(Array.isArray(sessions)).toBe(true);
  });

  it('returns sessions with correct userId', () => {
    const sessions = buildDemoSessions();
    sessions.forEach(s => expect(s.userId).toBe(DEMO_USER_ID));
  });

  it('returns sessions with valid WPM values', () => {
    const sessions = buildDemoSessions();
    sessions.forEach(s => {
      expect(s.wpm).toBeGreaterThan(0);
      expect(s.wpm).toBeLessThan(600);
    });
  });

  it('returns sessions with comprehension scores 0-100', () => {
    const sessions = buildDemoSessions();
    sessions.forEach(s => {
      expect(s.comprehensionScore).toBeGreaterThanOrEqual(0);
      expect(s.comprehensionScore).toBeLessThanOrEqual(100);
    });
  });

  it('returns sessions with valid timestamps', () => {
    const sessions = buildDemoSessions();
    sessions.forEach(s => {
      const d = new Date(s.createdAt);
      expect(d.getTime()).not.toBeNaN();
    });
  });

  it('returns sessions with difficulty levels', () => {
    const sessions = buildDemoSessions();
    sessions.forEach(s => {
      expect(['beginner', 'intermediate', 'advanced']).toContain(s.difficultyLevel);
    });
  });

  it('uses custom userId when provided', () => {
    const sessions = buildDemoSessions('custom-user');
    sessions.forEach(s => expect(s.userId).toBe('custom-user'));
  });
});

describe('demo constants', () => {
  it('exports expected demo credentials', () => {
    expect(DEMO_USER_ID).toBe('demo-user');
    expect(DEMO_EMAIL).toBe('demo@example.com');
  });
});
