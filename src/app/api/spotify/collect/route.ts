import { collectPlays } from "@/lib/plays";

export const dynamic = "force-dynamic";

/** hit daily by the cron in vercel.json; safe for anyone to call, since it only logs plays */
export async function GET() {
  try {
    await collectPlays();
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("collect plays", e);
    return Response.json({ ok: false }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
