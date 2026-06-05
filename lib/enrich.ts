import { ENRICH_THROTTLE_MS, fetchPlayerEvents } from "./albion";
import type {
  AlbionApiBattle,
  AlbionEventPlayer,
  AlbionKillEvent,
  KillPlayerRow,
} from "./types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Expand one kill event into a row per player in Participants ∪ GroupMembers,
// deduped by player Id. The same player can appear in both lists with different
// data (GroupMembers often reports IP 0), so we keep the entry with the higher
// AverageItemPower, and prefer one that actually carries a main-hand weapon.
function toPlayerRows(e: AlbionKillEvent): KillPlayerRow[] {
  const best = new Map<string, AlbionEventPlayer>();
  for (const p of [...(e.Participants ?? []), ...(e.GroupMembers ?? [])]) {
    if (!p?.Id) continue;
    const prev = best.get(p.Id);
    if (
      !prev ||
      p.AverageItemPower > prev.AverageItemPower ||
      (p.AverageItemPower === prev.AverageItemPower &&
        !prev.Equipment?.MainHand &&
        !!p.Equipment?.MainHand)
    ) {
      best.set(p.Id, p);
    }
  }

  const eventId = BigInt(e.EventId);
  const battleId = BigInt(e.BattleId);
  return [...best.values()].map((p) => ({
    eventId,
    battleId,
    playerId: p.Id,
    playerName: p.Name,
    guildName: p.GuildName,
    avgIp: p.AverageItemPower,
    mainHandType: p.Equipment?.MainHand?.Type ?? null,
  }));
}

// Gather every recoverable kill event for one battle and flatten it to per-player
// rows.
//
// The Albion API exposes no "all kills for battle X" endpoint, so we approach it
// from both sides: each player who scored a kill is queried via /kills, each who
// died via /deaths, and the two streams are unioned. A kill is also the victim's
// death, and victims rarely die >10 times in the window, so the /deaths side
// recovers kills that an active killer's last-10 /kills has already pushed out —
// in testing this raised coverage from ~65% to ~100%. Events are filtered to this
// battle and de-duplicated by EventId before being expanded into player rows.
export async function enrichBattleKills(
  battle: AlbionApiBattle
): Promise<KillPlayerRow[]> {
  const players = Object.values(battle.players || {});
  const killerIds = players.filter((p) => p.kills > 0).map((p) => p.id);
  const victimIds = players.filter((p) => p.deaths > 0).map((p) => p.id);

  const seenEvents = new Set<number>();
  const rows: KillPlayerRow[] = [];
  const collect = (events: AlbionKillEvent[]) => {
    for (const e of events) {
      if (e.BattleId !== battle.id || seenEvents.has(e.EventId)) continue;
      seenEvents.add(e.EventId);
      rows.push(...toPlayerRows(e));
    }
  };

  const requests: Array<[string, "kills" | "deaths"]> = [
    ...killerIds.map((id) => [id, "kills"] as [string, "kills"]),
    ...victimIds.map((id) => [id, "deaths"] as [string, "deaths"]),
  ];

  for (let i = 0; i < requests.length; i++) {
    const [id, which] = requests[i];
    collect(await fetchPlayerEvents(id, which));
    if (ENRICH_THROTTLE_MS > 0 && i < requests.length - 1) {
      await sleep(ENRICH_THROTTLE_MS);
    }
  }

  return rows;
}
