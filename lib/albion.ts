import type { AlbionApiBattle } from "./types";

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

export async function fetchBattlePage(offset: number): Promise<AlbionApiBattle[]> {
  const url = `${ALBION_API_BASE}?limit=${PAGE_LIMIT}&offset=${offset}&sort=recent&_=${Date.now()}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Albion API responded ${res.status} at offset ${offset}`);
  }
  return (await res.json()) as AlbionApiBattle[];
}
