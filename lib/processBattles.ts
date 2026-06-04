import type {
  AlbionApiBattle,
  GuildAccum,
  ProcessedBattle,
} from "./types";

type GuildPair = [string, GuildAccum];

// fame/death ratio gate: significant guilds must total >= 150k fame per death.
function checkMinFame(significantGuilds: GuildPair[]): boolean {
  let totalFame = 0;
  let totalDeaths = 0;
  for (const [, data] of significantGuilds) {
    totalFame += data.killFame;
    totalDeaths += data.deaths;
  }
  if (totalDeaths > 0) {
    return totalFame / totalDeaths >= 150000;
  }
  return false;
}

// Merge guilds that share an alliance into a single combined "A+B" entry.
function mergeAllies(significantGuilds: GuildPair[]): GuildPair[] {
  const allyMap: Record<string, { guilds: GuildPair[]; alliance: string }> = {};

  for (const [name, data] of significantGuilds) {
    const hasAlly = data.alliance && data.alliance !== "NoAlliance";
    const key = hasAlly ? data.alliance : name;
    const readableAlly = hasAlly ? data.alliance : "NoAlliance";
    if (!allyMap[key]) allyMap[key] = { guilds: [], alliance: readableAlly };
    allyMap[key].guilds.push([name, data]);
  }

  const merged: GuildPair[] = [];
  for (const { guilds, alliance } of Object.values(allyMap)) {
    if (guilds.length === 1) {
      merged.push(guilds[0]);
    } else {
      const mergedName = guilds
        .map(([name]) => name)
        .sort()
        .join("+");
      const mergedData = guilds.reduce<GuildAccum>(
        (acc, [, data]) => {
          acc.kills += data.kills;
          acc.deaths += data.deaths;
          acc.count += data.count;
          return acc;
        },
        { kills: 0, deaths: 0, count: 0, alliance, killFame: 0 }
      );
      merged.push([mergedName, mergedData]);
    }
  }
  return merged;
}

// Reduce one raw battle to the report shape, or null if it doesn't qualify.
// Semantics mirror the original server.js pipeline exactly.
export function processBattle(battle: AlbionApiBattle): ProcessedBattle | null {
  const guildMap: Record<string, GuildAccum> = {};

  for (const player of Object.values(battle.players)) {
    const guild = player.guildName || "NoGuild";
    const kills = player.kills || 0;
    const deaths = player.deaths || 0;
    const alliance = player.allianceName || "NoAlliance";

    if (!guildMap[guild]) {
      guildMap[guild] = { count: 0, alliance, kills: 0, deaths: 0, killFame: 0 };
    }
    guildMap[guild].kills += kills;
    guildMap[guild].deaths += deaths;
    guildMap[guild].count++;
  }

  for (const guild of Object.values(battle.guilds)) {
    // Guard: a guild listed in battle.guilds may have no counted players.
    if (guildMap[guild.name]) guildMap[guild.name].killFame = guild.killFame;
  }

  const significantGuilds = Object.entries(guildMap).filter(
    ([, data]) => data.count >= 10
  );

  if (significantGuilds.length < 1) return null;
  if (!checkMinFame(significantGuilds)) return null;

  const eligibleAlliances = new Set(
    significantGuilds.map(([, data]) => data.alliance || "NoAlliance")
  );

  const secondaryGuildsMatched = Object.entries(guildMap)
    .filter(
      ([, data]) =>
        data.count < 10 &&
        data.alliance &&
        data.alliance !== "NoAlliance" &&
        eligibleAlliances.has(data.alliance)
    )
    .map(([name, data]) => ({
      nome: name,
      players: data.count,
      ally: data.alliance,
      kills: data.kills,
      deaths: data.deaths,
    }));

  const mergedGuilds = mergeAllies(significantGuilds);
  if (mergedGuilds.length < 2) return null;

  const allianceCounts: Record<string, number> = {};
  for (const [, data] of mergedGuilds) {
    const alliance = data.alliance || "NoAlliance";
    allianceCounts[alliance] = (allianceCounts[alliance] || 0) + data.count;
  }
  for (const g of secondaryGuildsMatched) {
    const alliance = g.ally || "NoAlliance";
    allianceCounts[alliance] = (allianceCounts[alliance] || 0) + g.players;
  }

  const dominantAlly = Object.values(allianceCounts).some((count) => count > 25);
  if (dominantAlly) return null;

  const matchedNames = new Set(secondaryGuildsMatched.map((g) => g.nome));
  let participantsCount = 0;
  for (const [name, data] of Object.entries(guildMap)) {
    if (data.count <= 10 && !matchedNames.has(name)) {
      participantsCount += data.count;
    }
  }

  let winner: string | null = null;
  let maxKills = -1;
  for (const [name, data] of mergedGuilds) {
    if (data.kills > maxKills) {
      maxKills = data.kills;
      winner = name;
    }
  }
  if (!winner) return null;

  return {
    id: battle.id,
    data: battle.endTime,
    gilde: mergedGuilds.map(([name, data]) => ({
      nome: name,
      players: data.count,
      ally: data.alliance,
      kills: data.kills,
      deaths: data.deaths,
    })),
    vincitore: winner,
    secondary: secondaryGuildsMatched,
    ratti: participantsCount,
    fama: battle.totalFame,
    killsTotali: battle.totalKills,
  };
}
