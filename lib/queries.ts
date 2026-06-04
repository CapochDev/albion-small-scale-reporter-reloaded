import { sql } from "./db";
import type { ProcessedBattle, WeeklyReport } from "./types";
import { dayWindowRange } from "./timeWindow";
import { generaReportGilde } from "./report";

// Ingest cursor: newest battle id the job has scanned (not just stored). Used as
// the incremental cutoff so runs stay shallow. BIGINT returns as a string and ids
// exceed Number.MAX_SAFE_INTEGER, so we work in bigint.
export async function getIngestCursor(): Promise<bigint> {
  const rows = (await sql`
    SELECT last_scanned_id::text AS v FROM ingest_state WHERE id = 1
  `) as { v: string }[];
  return rows.length ? BigInt(rows[0].v) : BigInt(0);
}

export async function setIngestCursor(id: bigint): Promise<void> {
  await sql`
    INSERT INTO ingest_state (id, last_scanned_id)
    VALUES (1, ${id.toString()}::bigint)
    ON CONFLICT (id) DO UPDATE SET last_scanned_id = EXCLUDED.last_scanned_id
  `;
}

// Idempotent batch insert in a single HTTP transaction. ON CONFLICT makes
// re-runs and overlapping windows harmless.
export async function upsertBattles(
  items: { id: bigint; startTime: string; data: ProcessedBattle }[]
): Promise<number> {
  if (items.length === 0) return 0;
  await sql.transaction(
    items.map(
      (i) => sql`
        INSERT INTO battles (id, start_time, data)
        VALUES (
          ${i.id.toString()}::bigint,
          ${i.startTime}::timestamptz,
          ${JSON.stringify(i.data)}::jsonb
        )
        ON CONFLICT (id) DO NOTHING
      `
    )
  );
  return items.length;
}

// Battles inside a given day's evening window, richest fights first.
export async function getDailyWindowBattles(
  dayOffset: number
): Promise<ProcessedBattle[]> {
  const { start, end } = dayWindowRange(dayOffset);
  const rows = (await sql`
    SELECT data FROM battles
    WHERE start_time >= ${start} AND start_time <= ${end}
    ORDER BY (data->>'fama')::numeric DESC
  `) as { data: ProcessedBattle }[];
  return rows.map((r) => r.data);
}

// Aggregated guild report over the last 14 days of stored battles.
export async function getWeeklyReport(): Promise<WeeklyReport> {
  const rows = (await sql`
    SELECT data FROM battles
    WHERE start_time >= NOW() - INTERVAL '14 days'
  `) as { data: ProcessedBattle }[];
  return generaReportGilde(rows.map((r) => r.data));
}
