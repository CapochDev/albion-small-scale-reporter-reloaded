import DatePicker from "@/components/date-picker";
import BattleCard from "@/components/battle-card";
import { getDailyWindowBattlesForDate } from "@/lib/queries";
import { dateStrLabel, isValidDateStr, todayDateStr } from "@/lib/timeWindow";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: dateParam } = await searchParams;
  const today = todayDateStr();
  // Use the param only if it's a real date no later than today; else default to today.
  const date =
    dateParam && isValidDateStr(dateParam) && dateParam <= today
      ? dateParam
      : today;
  const battles = await getDailyWindowBattlesForDate(date);
  const label = dateStrLabel(date);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <p className="text-xs text-muted-foreground">
          {label} 19:00-22:00 UTC
        </p>
        <h1 className="font-heading text-2xl font-bold">Daily ASSR battles</h1>
        <DatePicker value={date} label={label} maxDate={today} />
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
