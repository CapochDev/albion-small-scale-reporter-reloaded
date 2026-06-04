import {
  getDailyWindowBattles,
  getDailyWindowBattlesForDate,
} from "@/lib/queries";
import { isValidDateStr } from "@/lib/timeWindow";

export const dynamic = "force-dynamic";

// Optional public API kept for parity with the old backend.
// Accepts ?date=YYYY-MM-DD (any past day) or the legacy ?day=today|yesterday.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;

  const date = params.get("date");
  if (date !== null) {
    if (!isValidDateStr(date)) {
      return Response.json(
        { error: "Use ?date=YYYY-MM-DD" },
        { status: 400 }
      );
    }
    return Response.json(await getDailyWindowBattlesForDate(date));
  }

  const day = params.get("day");
  const offset = day === "today" ? 0 : day === "yesterday" ? 1 : null;
  if (offset === null) {
    return Response.json(
      { error: "Use ?date=YYYY-MM-DD or ?day=today|yesterday" },
      { status: 400 }
    );
  }
  return Response.json(await getDailyWindowBattles(offset));
}
