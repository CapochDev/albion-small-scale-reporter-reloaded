import {
  fetchBattlePage,
  MAX_OFFSET,
  PAGE_LIMIT,
  MIN_PLAYERS,
  MAX_PLAYERS,
} from "@/lib/albion";
import { processBattle } from "@/lib/processBattles";
import { isInAnyEveningWindow } from "@/lib/timeWindow";
import { getIngestCursor, setIngestCursor, upsertBattles } from "@/lib/queries";
import type { ProcessedBattle } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60; // Vercel Hobby ceiling; a run budgets ~16-20s.

const THROTTLE_MS = 200;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Incremental, idempotent ingest. Pages recent battles from offset 0, keeps only
// new (id > stored max), in-window, 25-60 player battles, and upserts them.
// Triggered every 30 min by an external scheduler (cron-job.org) with the secret.
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const sinceId = await getIngestCursor();
  const rows: { id: bigint; startTime: string; data: ProcessedBattle }[] = [];
  let scanned = 0;
  let maxIdAfter = sinceId;

  for (let offset = 0; offset < MAX_OFFSET; offset += PAGE_LIMIT) {
    let page;
    try {
      page = await fetchBattlePage(offset);
    } catch (err) {
      console.error("[ingest] paging stopped:", err);
      break; // hard error (e.g. the API's offset ceiling) — stop paging
    }
    if (page.length === 0) break;

    let newInPage = 0;
    for (const battle of page) {
      scanned++;
      const id = BigInt(battle.id);
      if (id <= sinceId) continue; // already stored
      newInPage++;
      if (id > maxIdAfter) maxIdAfter = id;

      const players = Object.keys(battle.players || {}).length;
      if (players < MIN_PLAYERS || players > MAX_PLAYERS) continue;
      if (!isInAnyEveningWindow(new Date(battle.startTime))) continue;

      const processed = processBattle(battle);
      if (processed) {
        rows.push({ id, startTime: battle.startTime, data: processed });
      }
    }

    // Steady state: once an entire page is already-seen, we've caught up.
    if (sinceId > BigInt(0) && newInPage === 0) break;

    await sleep(THROTTLE_MS);
  }

  const upserted = await upsertBattles(rows);

  // Advance the cursor so the next run only pages through newer battles.
  if (maxIdAfter > sinceId) await setIngestCursor(maxIdAfter);

  return Response.json({
    upserted,
    scanned,
    qualifying: rows.length,
    maxIdBefore: sinceId.toString(),
    maxIdAfter: maxIdAfter.toString(),
  });
}
