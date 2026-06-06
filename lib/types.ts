// Shared types for the ASSR data pipeline and UI.

// --- Raw Albion API shapes (only the fields we read) ---
export interface AlbionApiPlayer {
  id: string;
  name: string;
  guildName: string | null;
  allianceName: string | null;
  kills: number;
  deaths: number;
}

export interface AlbionApiGuild {
  name: string;
  killFame: number;
}

export interface AlbionApiBattle {
  id: number;
  startTime: string; // ISO
  endTime: string; // ISO
  totalFame: number;
  totalKills: number;
  players: Record<string, AlbionApiPlayer>;
  guilds: Record<string, AlbionApiGuild>;
}

// --- Internal processing accumulator (the old `guildMap` value) ---
export interface GuildAccum {
  count: number;
  alliance: string; // 'NoAlliance' when none
  kills: number;
  deaths: number;
  killFame: number;
}

// --- Processed battle (stored as JSONB; legacy Italian field names kept) ---
export interface GuildEntry {
  nome: string;
  players: number;
  ally: string;
  kills: number;
  deaths: number;
}

export interface SecondaryGuild {
  nome: string;
  players: number;
  ally: string;
  kills: number;
  deaths: number;
}

export interface ProcessedBattle {
  id: number;
  data: string; // = battle.endTime (ISO)
  gilde: GuildEntry[];
  vincitore: string; // winning guild name
  secondary: SecondaryGuild[];
  ratti: number;
  fama: number; // = battle.totalFame
  killsTotali: number; // = battle.totalKills
}

// --- Weekly report ---
export interface WeeklyGuildStat {
  numero_battaglie: number;
  vittorie: number;
}
export type WeeklyReport = Record<string, WeeklyGuildStat>;
export interface WeeklyChartRow {
  guild: string;
  numero_battaglie: number;
  vittorie: number;
}

// --- DB row ---
export interface BattleRow {
  id: string; // BIGINT -> string from the driver
  start_time: string;
  data: ProcessedBattle; // JSONB auto-parsed
}

// --- Kill enrichment (from /players/<id>/kills and /deaths) ---

// A player inside a kill event's Participants / GroupMembers list. We read only
// the fields below; both lists share this shape.
export interface AlbionEventPlayer {
  Id: string;
  Name: string;
  GuildName: string;
  AverageItemPower: number;
  Equipment: { MainHand: { Type: string } | null };
}

// A kill event. /kills and /deaths return arrays of these; the same shape is
// shared by both endpoints. Participants are the players credited on the kill;
// GroupMembers are the killer's whole party (its entries may report IP 0).
export interface AlbionKillEvent {
  EventId: number;
  BattleId: number;
  Participants: AlbionEventPlayer[];
  GroupMembers: AlbionEventPlayer[];
}

// One persisted row of `kill_players`: a single player within one kill event.
export interface KillPlayerRow {
  eventId: bigint;
  battleId: bigint;
  playerId: string;
  playerName: string;
  guildName: string;
  avgIp: number;
  mainHandType: string | null; // Equipment.MainHand.Type (null if unarmed)
}

// One player deduped across a battle (their highest-item-power appearance),
// joined onto each battle by the daily query; `guild` maps it to a guild box.
export interface PlayerWeapon {
  playerId: string;
  name: string;
  guild: string | null;
  avgIp: number | null;
  mainHandType: string | null;
}

// A processed battle with its per-player weapon detail attached (UI shape).
export interface BattleWithPlayers extends ProcessedBattle {
  players: PlayerWeapon[];
}
