import { todayStr, addDaysStr, localDateStr } from './dates';

// Daily streaks, computed from the sessions already in memory.
//
// The streak used to come only from the `stats/{userId}` rollup written by the
// onSessionWritten Cloud Function. That function needs Blaze and is not
// deployed, so the document never exists and every real user's streak sat at 0
// forever — the badge never rendered, milestones never fired, and the
// motivational copy for streak >= 3 was unreachable.
//
// Days are local calendar days. Session timestamps are stored as UTC ISO
// strings, so slicing the string would put a 01:00 session in UTC+2 on the
// previous day and break the streak for late-night readers.

interface HasCreatedAt {
  createdAt: string;
}

/** Local calendar days (YYYY-MM-DD) on which at least one session happened. */
export function sessionDays(sessions: readonly HasCreatedAt[]): Set<string> {
  const days = new Set<string>();
  for (const s of sessions) {
    const d = new Date(s.createdAt);
    if (Number.isNaN(d.getTime())) continue; // ignore unparseable timestamps
    days.add(localDateStr(d));
  }
  return days;
}

/**
 * Consecutive days with at least one session, counting back from today.
 *
 * A streak stays alive when today has no session yet but yesterday did —
 * otherwise everyone's streak would read 0 until they had read that day.
 * Returns 0 once nothing has been read for a full day.
 *
 * Bounded by the sessions passed in: the store keeps only the most recent
 * page, so a streak longer than that cannot be observed from the client.
 */
export function calculateStreak(
  sessions: readonly HasCreatedAt[],
  today: string = todayStr(),
): number {
  const days = sessionDays(sessions);
  if (days.size === 0) return 0;

  let cursor = today;
  if (!days.has(cursor)) {
    cursor = addDaysStr(today, -1);
    if (!days.has(cursor)) return 0; // nothing today or yesterday — broken
  }

  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDaysStr(cursor, -1);
  }
  return streak;
}
