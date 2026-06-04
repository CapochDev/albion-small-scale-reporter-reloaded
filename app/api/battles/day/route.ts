import { getDailyWindowBattles } from "@/lib/queries";

export const dynamic = "force-dynamic";

// Optional public API kept for parity with the old backend.
export async function GET(request: Request) {
  const day = new URL(request.url).searchParams.get("day");
  const offset = day === "today" ? 0 : day === "yesterday" ? 1 : null;
  if (offset === null) {
    return Response.json(
      { error: "Use ?day=today or ?day=yesterday" },
      { status: 400 }
    );
  }
  return Response.json(await getDailyWindowBattles(offset));
}
