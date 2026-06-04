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

// --- Absolute-date variants (drive the date picker) ---------------------------
// The picker speaks in plain `YYYY-MM-DD` calendar strings (no timezone). We treat
// that string as the UTC calendar date so it lines up with the UTC evening window.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// True only for a well-formed, real `YYYY-MM-DD` (rejects e.g. 2026-13-40).
export function isValidDateStr(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

// Today's UTC calendar date as `YYYY-MM-DD` (the picker's default/max).
export function todayDateStr(): string {
  const d = dayWindowDate(0);
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${d.getUTCFullYear()}-${mm}-${dd}`;
}

// dd/mm/yyyy label from a `YYYY-MM-DD` string (no Date round-trip → no TZ shift).
export function dateStrLabel(value: string): string {
  const [y, m, d] = value.split("-");
  return `${d}/${m}/${y}`;
}

// The 19:00–21:59:59.999 UTC evening window for an absolute UTC calendar date.
export function dayWindowRangeForDate(value: string): { start: string; end: string } {
  const [y, m, d] = value.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d, 19, 0, 0, 0));
  const end = new Date(Date.UTC(y, m - 1, d, 21, 59, 59, 999));
  return { start: start.toISOString(), end: end.toISOString() };
}
