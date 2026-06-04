import { getWeeklyReport } from "@/lib/queries";

export const dynamic = "force-dynamic";

// Optional public API kept for parity with the old backend.
export async function GET() {
  return Response.json(await getWeeklyReport());
}
