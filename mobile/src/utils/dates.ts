// Local-timezone date helpers. Using these instead of toISOString() avoids the
// UTC off-by-one bug (local midnight serialises to the previous UTC day in +N zones).

/** 'YYYY-MM-DD' in the device's local timezone. */
export function localDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayStr(): string {
  return localDateStr();
}

/** Add (or subtract, with a negative) whole days to a 'YYYY-MM-DD' string. */
export function addDaysStr(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return localDateStr(d);
}

/** A 'YYYY-MM-DD' date is due if it is today or earlier (lexicographic compare is valid here). */
export function isDue(dueStr: string): boolean {
  return dueStr <= todayStr();
}
