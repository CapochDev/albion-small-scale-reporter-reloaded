// Game-specific accent colors and formatting shared by the UI.
// These are Albion brand/game colors (not theme tokens), so they're literal hex.

export const WIN_COLOR = "#3FB950";
export const LOSS_COLOR = "#E5534B";
export const WINNER_GOLD = "#E3B341";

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

// Render a stored ISO timestamp (possibly high-precision) as short UTC date+time.
export function formatBattleDate(iso: string): string {
  const cleaned = iso.replace(/\.\d+Z$/, "Z");
  return new Date(cleaned).toLocaleString([], {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "UTC",
  });
}
