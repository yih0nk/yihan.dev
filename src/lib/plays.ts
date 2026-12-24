import { redis } from "@/lib/redis";
import { getRecentPlays, getTopArtists, type Play, type TopArtist } from "@/lib/spotify";

/**
 * The week's top artists. Spotify's shortest window is about four weeks, so the
 * list barely moved; this keeps its own log of plays and counts the last seven days.
 */
const LOG = "spotify:plays";
const DAY = 24 * 60 * 60 * 1000;
const TOP_N = 5;

/** Only the deployed site writes: .env.local points at the same database. */
const canWrite = () => process.env.VERCEL_ENV === "production" && Boolean(process.env.VERCEL_REGION);

/** Adds the last 50 plays to the log, at most every ten minutes; repeats are ignored. */
export async function collectPlays(now = Date.now()): Promise<void> {
  if (!canWrite()) return;
  const due = await redis.set("spotify:plays:lock", 1, { nx: true, ex: 600 });
  if (!due) return;
  const plays = await getRecentPlays();
  if (plays.length) {
    const [first, ...rest] = plays.map((p) => ({ score: p.at, member: p }));
    await redis.zadd(LOG, first, ...rest);
  }
  await redis.zremrangebyscore(LOG, 0, now - 9 * DAY);
}

/** Most plays first; a tie goes to whoever was played last. */
export function rankWeek(plays: Play[], now: number): TopArtist[] {
  const by = new Map<string, TopArtist & { n: number; last: number }>();
  for (const p of plays) {
    if (p.at < now - 7 * DAY) continue;
    const a = by.get(p.url) ?? { name: p.name, url: p.url, n: 0, last: 0 };
    a.n += 1;
    a.last = Math.max(a.last, p.at);
    by.set(p.url, a);
  }
  return [...by.values()]
    .sort((a, b) => b.n - a.n || b.last - a.last)
    .slice(0, TOP_N)
    .map(({ name, url }) => ({ name, url }));
}

/** This week's artists once the log covers a week; Spotify's four-week list until then. */
export async function getWeeklyArtists(now = Date.now()): Promise<TopArtist[] | null> {
  try {
    await collectPlays(now).catch((e) => console.error("collect plays", e));
    const plays = await redis.zrange<Play[]>(LOG, now - 9 * DAY, now, { byScore: true });
    const covered = plays.length > 0 && plays[0].at <= now - 6 * DAY;
    const week = covered ? rankWeek(plays, now) : [];
    if (week.length === TOP_N) return week;
  } catch (e) {
    console.error("weekly artists", e);
  }
  return getTopArtists();
}
