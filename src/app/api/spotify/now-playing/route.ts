import { getNowPlaying, isConfigured } from "@/lib/spotify";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET() {
  if (!isConfigured()) {
    // not an error: a 200 with a flag keeps this off the client's error branch
    return Response.json(
      { configured: false, track: null },
      { headers: { "Cache-Control": "public, s-maxage=300" } },
    );
  }

  try {
    const track = await getNowPlaying();
    return Response.json(
      { configured: true, track },
      {
        headers: {
          // 5 s, no stale window: a cached progress_ms is wrong by the age of the cache (client reads Age)
          "Cache-Control": "public, s-maxage=5, must-revalidate",
        },
      },
    );
  } catch {
    // A Spotify outage should degrade to a quiet readout, never a broken page.
    return Response.json(
      { configured: true, track: null },
      { headers: { "Cache-Control": "public, s-maxage=30" } },
    );
  }
}
