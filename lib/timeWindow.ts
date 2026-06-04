// The "small scale" prime-time window: 19:00:00.000 – 21:59:59.999 UTC each day.
export const WINDOW_START_HOUR = 19;
export const WINDOW_END_HOUR = 22; // exclusive

// True if a battle's start falls inside ANY day's evening window (used at ingest).
export function isInAnyEveningWindow(date: Date): boolean {
  const h = date.getUTCHours();
  return h >= WINDOW_START_HOUR && h < WINDOW_END_HOUR;
}

// The UTC date (midnight) `dayOffset` days before today.
export function dayWindowDate(dayOffset: number): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - dayOffset)
  );
}

// ISO start/end of a given day's evening window. dayOffset 0 = today, 1 = yesterday.
export function dayWindowRange(dayOffset: number): { start: string; end: string } {
  const d = dayWindowDate(dayOffset);
  const start = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 19, 0, 0, 0)
  );
  const end = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 21, 59, 59, 999)
  );
  return { start: start.toISOString(), end: end.toISOString() };
}

// dd/mm/yyyy label for the window's date (UTC).
export function dayWindowLabel(dayOffset: number): string {
  const d = dayWindowDate(dayOffset);
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}
