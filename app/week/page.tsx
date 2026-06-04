import WeeklyChart from "@/components/weekly-chart";
import { getWeeklyReport } from "@/lib/queries";
import type { WeeklyChartRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function WeekPage() {
  const report = await getWeeklyReport();
  const rows: WeeklyChartRow[] = Object.entries(report)
    .map(([guild, s]) => ({
      guild,
      numero_battaglie: s.numero_battaglie,
      vittorie: s.vittorie,
    }))
    .sort((a, b) => b.numero_battaglie - a.numero_battaglie);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <h1 className="mb-6 text-center font-heading text-2xl font-bold">
        Weekly Guild Report
      </h1>
      {rows.length === 0 ? (
        <p className="text-center text-muted-foreground">
          No battles recorded in the last 14 days yet.
        </p>
      ) : (
        <WeeklyChart data={rows} />
      )}
    </main>
  );
}
