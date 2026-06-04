// Game-specific accent colors and formatting shared by the UI.
// These are Albion brand/game colors (not theme tokens), so they're literal hex.

export const WIN_COLOR = "#3FB950";
export const LOSS_COLOR = "#E5534B";
export const WINNER_GOLD = "#E3B341";
// Podium accents for the weekly ranking ladder (gold / silver / bronze).
export const PODIUM_COLORS = ["#E3B341", "#C4CAD4", "#CD7F32"] as const;

// Win rate as a rounded whole-percent string, e.g. "75%". Guards 0 battles.
export function formatWinrate(victories: number, battles: number): string {
  if (battles <= 0) return "0%";
  return `${Math.round((victories / battles) * 100)}%`;
}

export function formatFame(fame: number): string {
  return fame.toLocaleString("de-DE");
}

// Fame tier: <=1M blue, >1M & <5M yellow, >=5M red (mirrors the original).
export function fameColor(fame: number): string {
  if (fame >= 5_000_000) return LOSS_COLOR;
  if (fame > 1_000_000) return "#ffc75f";
  return "#0081cf";
}

// Rats tier: <=5 blue, 6-10 yellow, >10 red.
export function ratsColor(rats: number): string {
  if (rats <= 5) return "#0081cf";
  if (rats <= 10) return "#ffc75f";
  return LOSS_COLOR;
}

// Render a stored ISO timestamp (possibly high-precision) as dd/mm/yyyy, HH:mm in
// UTC. Built manually (not toLocaleString) so server and client produce identical
// output regardless of runtime locale — otherwise SSR hydration mismatches.
export function formatBattleDate(iso: string): string {
  const d = new Date(iso.replace(/\.\d+Z$/, "Z"));
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = d.getUTCFullYear();
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const min = String(d.getUTCMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy}, ${hh}:${min}`;
}
