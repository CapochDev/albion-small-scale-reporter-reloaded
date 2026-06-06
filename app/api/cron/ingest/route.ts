import {
  fetchBattlePage,
  fetchBattleById,
  MAX_OFFSET,
  PAGE_LIMIT,
  MIN_PLAYERS,
  MAX_PLAYERS,
  THROTTLE_MS,
  ENRICH_DEADLINE_MS,
  ENRICH_BACKFILL_LIMIT,
} from "@/lib/albion";
import { after } from "next/server";
import { processBattle } from "@/lib/processBattles";
import { enrichBattleKills } from "@/lib/enrich";
import { isInAnyEveningWindow } from "@/lib/timeWindow";
import {
  getIngestCursor,
  setIngestCursor,
  upsertBattles,
  upsertKillPlayers,
  markBattleEnriched,
  getUnenrichedBattleIds,
} from "@/lib/queries";
import type { AlbionApiBattle, ProcessedBattle } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// Vercel Hobby ceiling. The HTTP response returns right after the battle upsert
// (a few seconds, well under the external scheduler's ~30s timeout); kill
// enrichment then runs via `after()` for the rest of this budget.
export const maxDuration = 60;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Incremental, idempotent ingest. Pages recent battles from offset 0, keeps only
// new (id > stored max), in-window, 25-60 player battles, and upserts them.
// Triggered every 30 min by an external scheduler (cron-job.org) with the secret.
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const startedAt = Date.now();
  const sinceId = await getIngestCursor();
  const rows: { id: bigint; startTime: string; data: ProcessedBattle }[] = [];
  // Raw qualifying battles kept in memory so we can enrich them this run without
  // re-fetching (deduped by id, since shifting offsets can repeat a battle).
  const qualifyingRaw = new Map<number, AlbionApiBattle>();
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
        qualifyingRaw.set(battle.id, battle);
      }
    }

    // Steady state: once an entire page is already-seen, we've caught up.
    if (sinceId > BigInt(0) && newInPage === 0) break;

    await sleep(THROTTLE_MS);
  }

  const upserted = await upsertBattles(rows);

  // Advance the cursor so the next run only pages through newer battles.
  if (maxIdAfter > sinceId) await setIngestCursor(maxIdAfter);

  // --- Kill enrichment (after the response) ---------------------------------
  // Gathering per-player kill detail (each event's Participants ∪ GroupMembers
  // with guild, item power, main-hand type) makes many slow Albion API calls and
  // can run tens of seconds — past the external scheduler's ~30s request timeout.
  // So we schedule it with `after()`: the response below is sent immediately, then
  // this runs in the same invocation (bounded by maxDuration). It enriches the
  // battles stored this run, then backfills earlier ones still missing detail,
  // under a wall-clock deadline; whatever it can't reach is retried next run via
  // the unenriched-battle backfill.
  after(async () => {
    let battlesEnriched = 0;
    let playersUpserted = 0;
    const outOfTime = () => Date.now() - startedAt > ENRICH_DEADLINE_MS;

    const enrichOne = async (raw: AlbionApiBattle) => {
      const players = await enrichBattleKills(raw);
      playersUpserted += await upsertKillPlayers(players);
      await markBattleEnriched(BigInt(raw.id));
      battlesEnriched++;
    };

    try {
      // Fresh battles first — their players' last-10 kills/deaths are most likely
      // to still hold this battle's events.
      for (const raw of qualifyingRaw.values()) {
        if (outOfTime()) break;
        await enrichOne(raw);
      }

      // Backfill earlier stored battles that weren't enriched yet (those just
      // enriched above are already excluded by markBattleEnriched).
      if (!outOfTime()) {
        const backfillIds = await getUnenrichedBattleIds(ENRICH_BACKFILL_LIMIT);
        for (const id of backfillIds) {
          if (outOfTime()) break;
          const raw = await fetchBattleById(id);
          if (!raw) {
            // No longer served by the API — mark it so we stop retrying forever.
            await markBattleEnriched(id);
            continue;
          }
          await enrichOne(raw);
        }
      }
      console.log(
        `[ingest] enriched ${battlesEnriched} battles, ${playersUpserted} player rows` +
          (outOfTime() ? " (hit deadline; rest retried next run)" : "")
      );
    } catch (err) {
      console.error("[ingest] enrichment failed:", err);
    }
  });

  return Response.json({
    upserted,
    scanned,
    qualifying: rows.length,
    enrichmentScheduled: qualifyingRaw.size,
    maxIdBefore: sinceId.toString(),
    maxIdAfter: maxIdAfter.toString(),
  });
}
