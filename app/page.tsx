import DaySelect from "@/components/day-select";
import BattleCard from "@/components/battle-card";
import { getDailyWindowBattles } from "@/lib/queries";
import { dayWindowLabel } from "@/lib/timeWindow";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  const { day: dayParam } = await searchParams;
  const day = dayParam === "yesterday" ? "yesterday" : "today";
  const dayOffset = day === "today" ? 0 : 1;
  const battles = await getDailyWindowBattles(dayOffset);
  const label = dayWindowLabel(dayOffset);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <p className="text-xs text-muted-foreground">
          {label} 19:00-22:00 UTC
        </p>
        <h1 className="font-heading text-2xl font-bold">Daily ASSR battles</h1>
        <DaySelect value={day} />
      </div>

      {battles.length === 0 ? (
        <p className="text-center text-muted-foreground">
          No battles recorded for this window yet.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {battles.map((b) => (
            <BattleCard key={b.id} battle={b} />
          ))}
        </div>
      )}
    </main>
  );
}
