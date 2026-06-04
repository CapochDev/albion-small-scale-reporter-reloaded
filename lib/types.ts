// Shared types for the ASSR data pipeline and UI.

// --- Raw Albion API shapes (only the fields we read) ---
export interface AlbionApiPlayer {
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
