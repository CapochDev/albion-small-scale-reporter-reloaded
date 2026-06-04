import type { AlbionApiBattle } from "./types";

// Albion Online public game-info API (Amsterdam / EU).
export const ALBION_API_BASE =
  "https://gameinfo-ams.albiononline.com/api/gameinfo/battles";
export const PAGE_LIMIT = 50;
export const MIN_PLAYERS = 25;
export const MAX_PLAYERS = 60;

// Shallow cap: incremental ingest only ever reaches a few hours back, so this
// stays far below the API's ~offset-10000 hard ceiling. It exists only as
// catch-up headroom if a few runs are missed.
export const MAX_OFFSET = 4000;

export async function fetchBattlePage(offset: number): Promise<AlbionApiBattle[]> {
  const url = `${ALBION_API_BASE}?limit=${PAGE_LIMIT}&offset=${offset}&sort=recent&_=${Date.now()}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Albion API responded ${res.status} at offset ${offset}`);
  }
  return (await res.json()) as AlbionApiBattle[];
}
