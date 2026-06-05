import { ENRICH_THROTTLE_MS, fetchPlayerEvents } from "./albion";
import type { AlbionApiBattle, AlbionKillEvent, KillRow } from "./types";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Map a raw kill event to the row we persist.
function toKillRow(e: AlbionKillEvent): KillRow {
  return {
    eventId: BigInt(e.EventId),
    battleId: BigInt(e.BattleId),
    killerId: e.Killer.Id,
    killerName: e.Killer.Name,
    killerAvgIp: e.Killer.AverageItemPower,
    killerMainHand: e.Killer.Equipment?.MainHand ?? null,
    victimId: e.Victim.Id,
    victimName: e.Victim.Name,
    victimAvgIp: e.Victim.AverageItemPower,
  };
}

// Gather every recoverable kill event for one battle.
//
// The Albion API exposes no "all kills for battle X" endpoint, so we approach it
// from both sides: each player who scored a kill is queried via /kills, each who
// died via /deaths, and the two streams are unioned. A kill is also the victim's
// death, and victims rarely die >10 times in the window, so the /deaths side
// recovers kills that an active killer's last-10 /kills has already pushed out —
// in testing this raised coverage from ~65% to ~100%. Events are filtered to this
// battle and de-duplicated by EventId.
export async function enrichBattleKills(
  battle: AlbionApiBattle
): Promise<KillRow[]> {
  const players = Object.values(battle.players || {});
  const killerIds = players.filter((p) => p.kills > 0).map((p) => p.id);
  const victimIds = players.filter((p) => p.deaths > 0).map((p) => p.id);

  const byEvent = new Map<number, KillRow>();
  const collect = (events: AlbionKillEvent[]) => {
    for (const e of events) {
      if (e.BattleId !== battle.id || byEvent.has(e.EventId)) continue;
      byEvent.set(e.EventId, toKillRow(e));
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

  return [...byEvent.values()];
}
