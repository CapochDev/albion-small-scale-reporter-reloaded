import { sql } from "./db";
import type { KillRow, ProcessedBattle, WeeklyReport } from "./types";
import { dayWindowRange, dayWindowRangeForDate } from "./timeWindow";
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

// Idempotent batch insert of a battle's kill events. event_id is the PK, so
// re-runs and the kill/death union's overlaps collapse harmlessly. MainHand is
// stored as JSONB (NULL when the killer was unarmed).
export async function upsertKills(rows: KillRow[]): Promise<number> {
  if (rows.length === 0) return 0;
  await sql.transaction(
    rows.map(
      (k) => sql`
        INSERT INTO kills (
          event_id, battle_id,
          killer_id, killer_name, killer_avg_ip, killer_mainhand,
          victim_id, victim_name, victim_avg_ip
        )
        VALUES (
          ${k.eventId.toString()}::bigint,
          ${k.battleId.toString()}::bigint,
          ${k.killerId}, ${k.killerName}, ${k.killerAvgIp},
          ${k.killerMainHand ? JSON.stringify(k.killerMainHand) : null}::jsonb,
          ${k.victimId}, ${k.victimName}, ${k.victimAvgIp}
        )
        ON CONFLICT (event_id) DO NOTHING
      `
    )
  );
  return rows.length;
}

// Mark a battle as kill-enriched so later runs skip it.
export async function markBattleEnriched(id: bigint): Promise<void> {
  await sql`
    UPDATE battles SET enriched_at = NOW() WHERE id = ${id.toString()}::bigint
  `;
}

// Ids of recently stored battles whose kills haven't been gathered yet, newest
// first. Bounded to the last 3 days: older battles' players have long since
// scrolled past their last-10 kills/deaths, so backfilling them is futile.
export async function getUnenrichedBattleIds(limit: number): Promise<bigint[]> {
  const rows = (await sql`
    SELECT id::text AS v FROM battles
    WHERE enriched_at IS NULL AND start_time >= NOW() - INTERVAL '3 days'
    ORDER BY start_time DESC
    LIMIT ${limit}
  `) as { v: string }[];
  return rows.map((r) => BigInt(r.v));
}

// Battles inside an [start, end] window, richest fights first.
async function battlesInRange(
  start: string,
  end: string
): Promise<ProcessedBattle[]> {
  const rows = (await sql`
    SELECT data FROM battles
    WHERE start_time >= ${start} AND start_time <= ${end}
    ORDER BY (data->>'fama')::numeric DESC
  `) as { data: ProcessedBattle }[];
  return rows.map((r) => r.data);
}

// Battles inside a given day's evening window (dayOffset 0 = today, 1 = yesterday).
export async function getDailyWindowBattles(
  dayOffset: number
): Promise<ProcessedBattle[]> {
  const { start, end } = dayWindowRange(dayOffset);
  return battlesInRange(start, end);
}

// Battles inside the evening window of an absolute UTC date (`YYYY-MM-DD`).
export async function getDailyWindowBattlesForDate(
  date: string
): Promise<ProcessedBattle[]> {
  const { start, end } = dayWindowRangeForDate(date);
  return battlesInRange(start, end);
}

// Aggregated guild report over the last 14 days of stored battles.
export async function getWeeklyReport(): Promise<WeeklyReport> {
  const rows = (await sql`
    SELECT data FROM battles
    WHERE start_time >= NOW() - INTERVAL '14 days'
  `) as { data: ProcessedBattle }[];
  return generaReportGilde(rows.map((r) => r.data));
}
