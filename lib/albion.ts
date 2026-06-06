import type { AlbionApiBattle, AlbionKillEvent } from "./types";

// Read a positive integer from the environment, falling back to a default.
function intEnv(name: string, fallback: number, min = 1): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= min ? n : fallback;
}

// Albion Online public game-info API (Amsterdam / EU).
export const ALBION_API_BASE =
  "https://gameinfo-ams.albiononline.com/api/gameinfo/battles";

// Battles per API request. The Albion API caps this at 50 (higher values are
// clamped server-side), so 50 is both the default and the practical maximum.
export const PAGE_LIMIT = intEnv("ALBION_PAGE_LIMIT", 50);

export const MIN_PLAYERS = 25;
export const MAX_PLAYERS = 60;

// Shallow cap: incremental ingest only ever reaches a few hours back, so this
// stays far below the API's ~offset-10000 hard ceiling. It exists only as
// catch-up headroom if a few runs are missed.
export const MAX_OFFSET = intEnv("INGEST_MAX_OFFSET", 4000);

// Delay between page requests (ms). 0 disables throttling.
export const THROTTLE_MS = intEnv("INGEST_THROTTLE_MS", 200, 0);

// --- Kill enrichment tuning ---
// Delay between the many per-player kill/death requests (ms). 0 disables it.
export const ENRICH_THROTTLE_MS = intEnv("ENRICH_THROTTLE_MS", 120, 0);
// Wall-clock budget for the whole enrichment phase. Checked between battles so a
// run stops starting new battles once it nears the function's maxDuration; any
// left unenriched are retried on the next run (see route's backfill).
export const ENRICH_DEADLINE_MS = intEnv("ENRICH_DEADLINE_MS", 40000);
// Cap on already-stored-but-unenriched battles to backfill per run.
export const ENRICH_BACKFILL_LIMIT = intEnv("ENRICH_BACKFILL_LIMIT", 5);

export async function fetchBattlePage(offset: number): Promise<AlbionApiBattle[]> {
  const url = `${ALBION_API_BASE}?limit=${PAGE_LIMIT}&offset=${offset}&sort=recent&_=${Date.now()}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Albion API responded ${res.status} at offset ${offset}`);
  }
  return (await res.json()) as AlbionApiBattle[];
}

// A single battle's full detail (includes the `players` map with ids). Used to
// re-hydrate a stored battle during backfill, since we only keep the processed
// shape in the DB. Returns null on any non-OK response so backfill can skip it.
export async function fetchBattleById(
  id: bigint
): Promise<AlbionApiBattle | null> {
  const url = `${ALBION_API_BASE}/${id.toString()}?_=${Date.now()}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as AlbionApiBattle;
}

// The Albion API base without the trailing `/battles` segment, for sibling
// resources like /players/<id>/kills.
const ALBION_GAMEINFO_BASE = ALBION_API_BASE.replace(/\/battles$/, "");

// A player's most recent kills or deaths (the API caps both at 10, no paging).
// `which` selects the endpoint; both return the same kill-event shape. Returns
// [] on any non-OK response so one bad player can't abort a battle's enrichment.
export async function fetchPlayerEvents(
  playerId: string,
  which: "kills" | "deaths"
): Promise<AlbionKillEvent[]> {
  const url = `${ALBION_GAMEINFO_BASE}/players/${playerId}/${which}?_=${Date.now()}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return [];
  return (await res.json()) as AlbionKillEvent[];
}
