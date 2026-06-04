import type { ProcessedBattle, WeeklyReport } from "./types";

// Per-guild battle/victory tally over a set of processed battles.
// Skips merged-alliance entries (names containing '+'), as the original did.
export function generaReportGilde(battaglie: ProcessedBattle[]): WeeklyReport {
  const gildaCount: WeeklyReport = {};

  for (const battaglia of battaglie) {
    if (battaglia.gilde.some((g) => g.nome.includes("+"))) continue;

    for (const gilda of battaglia.gilde) {
      if (!gildaCount[gilda.nome]) {
        gildaCount[gilda.nome] = { numero_battaglie: 0, vittorie: 0 };
      }
      gildaCount[gilda.nome].numero_battaglie++;
      if (battaglia.vincitore === gilda.nome) gildaCount[gilda.nome].vittorie++;
    }
  }

  return gildaCount;
}
