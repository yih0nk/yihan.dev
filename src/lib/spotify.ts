/**
 * Spotify — "now playing", server-side only.
 *
 * Spotify's user-scoped endpoints need a token that belongs to a person, and
 * user tokens expire hourly. The only credential worth storing is the REFRESH
 * token, which is exchanged for a fresh access token on demand. That exchange
 * uses the client secret, so every line in this file runs on the server and
 * nothing here may ever be imported into a client component.
 *
 * Setup is a one-time dance, documented in .env.example:
 *   1. put SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local
 *   2. visit /api/spotify/login, approve, copy the refresh token it prints
 *   3. put it in SPOTIFY_REFRESH_TOKEN and restart
 *
 * Absent any of the three the module reports `configured: false` and the
 * homepage keeps its now-playing readout hidden rather than showing a heading
 * over two empty lines. A missing integration is not an error state — the page
 * should look deliberate, not broken.
 */

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const NOW_PLAYING_URL = "https://api.spotify.com/v1/me/player/currently-playing";
const RECENT_URL = "https://api.spotify.com/v1/me/player/recently-played?limit=1";
/**
 * `short_term` is Spotify's rolling ~4 weeks. `medium_term` (~6 months) is
 * steadier but that steadiness is the problem: a block that never changes is a
 * hardcoded list with extra steps, and the whole point of replacing the written
 * favourites was to show something that moves.
 */
/** Five: enough to read as a taste, short enough to stay one quiet line. */
const TOP_ARTISTS_URL =
  "https://api.spotify.com/v1/me/top/artists?time_range=short_term&limit=5";

/** How long a "now playing" answer may be reused, and how long to wait for one. */
const fresh = () => ({ next: { revalidate: 10 }, signal: AbortSignal.timeout(3000) });

export interface NowPlaying {
  title: string;
  artist: string;
  album: string;
  url: string;
  /** Dominant colour is not available from the API; the caller picks one. */
  image: string | null;
  /** False when nothing is playing and this is the last thing that did. */
  isPlaying: boolean;
  /** Position within the track, ms. Zero for a recently-played fallback. */
  progressMs: number;
  /** Track length, ms. Zero when Spotify does not report one. */
  durationMs: number;
}

function credentials() {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  const refresh = process.env.SPOTIFY_REFRESH_TOKEN;
  if (!id || !secret || !refresh) return null;
  return { id, secret, refresh };
}

export function isConfigured(): boolean {
  return credentials() !== null;
}

/**
 * Exchange the refresh token for an access token.
 *
 * Not cached in module scope: serverless invocations do not share memory
 * reliably. It is kept in Next's data cache for ten minutes instead (a token
 * lives an hour), so a busy homepage asks Spotify for one every ten minutes
 * rather than one per render.
 */
async function accessToken(live = false): Promise<string | null> {
  const creds = credentials();
  if (!creds) return null;

  const basic = Buffer.from(`${creds.id}:${creds.secret}`).toString("base64");
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: creds.refresh,
    }),
    ...(live ? { cache: "no-store" as const } : { next: { revalidate: 600 } }),
    signal: AbortSignal.timeout(3000),
  });

  if (!res.ok) return null;
  const json = (await res.json()) as { access_token?: unknown };
  return typeof json.access_token === "string" ? json.access_token : null;
}

/** Narrow one track object without trusting its shape. */
function readTrack(raw: unknown, isPlaying: boolean, progressMs = 0): NowPlaying | null {
  if (typeof raw !== "object" || raw === null) return null;
  const t = raw as Record<string, unknown>;

  const title = typeof t.name === "string" ? t.name : null;
  if (!title) return null;

  const artists = Array.isArray(t.artists) ? t.artists : [];
  const artist = artists
    .map((a) => (typeof a === "object" && a !== null ? (a as { name?: unknown }).name : null))
    .filter((n): n is string => typeof n === "string")
    .join(", ");

  const album = typeof t.album === "object" && t.album !== null ? (t.album as Record<string, unknown>) : {};
  const images = Array.isArray(album.images) ? album.images : [];
  const first = images[0];
  const image =
    typeof first === "object" && first !== null && typeof (first as { url?: unknown }).url === "string"
      ? ((first as { url: string }).url)
      : null;

  const urls = typeof t.external_urls === "object" && t.external_urls !== null
    ? (t.external_urls as { spotify?: unknown })
    : {};

  const durationMs =
    typeof t.duration_ms === "number" && Number.isFinite(t.duration_ms) ? t.duration_ms : 0;

  return {
    title,
    artist: artist || "unknown",
    album: typeof album.name === "string" ? album.name : "",
    url: typeof urls.spotify === "string" ? urls.spotify : "https://open.spotify.com",
    image,
    isPlaying,
    // Never let a stale or oversized position run past the end of the track —
    // the tonearm's position is derived from this and would swing off the disc.
    progressMs: durationMs ? Math.max(0, Math.min(progressMs, durationMs)) : Math.max(0, progressMs),
    durationMs,
  };
}

/**
 * What is playing, or — when nothing is — the last thing that did.
 *
 * The fallback matters more than it looks: a portfolio is mostly read while its
 * owner is asleep, and "now playing: nothing" is a worse answer than the last
 * track. Spotify signals "nothing playing" with a 204 and an empty body.
 */
export async function getNowPlaying(): Promise<NowPlaying | null> {
  const token = await accessToken();
  if (!token) return null;

  const headers = { Authorization: `Bearer ${token}` };

  // Cached for ten seconds, not uncached: an uncached fetch turns the whole
  // homepage into a fresh server render (and a Spotify call) on every visit.
  const live = await fetch(NOW_PLAYING_URL, { headers, ...fresh() });
  if (live.status === 200) {
    const json = (await live.json()) as {
      item?: unknown;
      is_playing?: unknown;
      progress_ms?: unknown;
    };
    const progress =
      typeof json.progress_ms === "number" && Number.isFinite(json.progress_ms)
        ? json.progress_ms
        : 0;
    const track = readTrack(json.item, json.is_playing === true, progress);
    if (track) return track;
  }

  const recent = await fetch(RECENT_URL, { headers, ...fresh() });
  if (!recent.ok) return null;
  const json = (await recent.json()) as { items?: unknown };
  const items = Array.isArray(json.items) ? json.items : [];
  const first = items[0];
  if (typeof first !== "object" || first === null) return null;
  return readTrack((first as { track?: unknown }).track, false);
}

/** A track plus when it was read, so the client can age its position. */
export interface InitialNowPlaying extends NowPlaying {
  fetchedAt: number;
}

/**
 * The now-playing state for the server render, so the homepage's record arrives
 * already carrying real data instead of a blank disc waiting on a poll.
 *
 * Never throws and never hangs: the page it feeds is regenerated on a schedule,
 * and a slow Spotify must not hold that up. `null` degrades to the client poll.
 */
export async function getInitialNowPlaying(): Promise<InitialNowPlaying | null> {
  if (!isConfigured()) return null;
  try {
    const track = await Promise.race([
      getNowPlaying(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
    ]);
    return track ? { ...track, fetchedAt: Date.now() } : null;
  } catch {
    return null;
  }
}

export interface TopArtist {
  name: string;
  url: string;
}

/** One play: the track's lead artist and when it was heard. */
export interface Play extends TopArtist {
  at: number;
}

/** The last 50 plays, the most Spotify hands out. Throws when it cannot answer, so a miss is logged. */
export async function getRecentPlays(): Promise<Play[]> {
  const token = await accessToken(true);
  if (!token) throw new Error("no spotify token");
  const res = await fetch("https://api.spotify.com/v1/me/player/recently-played?limit=50", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`recently played: ${res.status}`);
  const json = (await res.json()) as {
    items?: { played_at?: string; track?: { artists?: { name?: string; external_urls?: { spotify?: string } }[] } }[];
  };
  return (json.items ?? []).flatMap((i) => {
    const a = i.track?.artists?.[0];
    const at = Date.parse(i.played_at ?? "");
    return a?.name && a.external_urls?.spotify && Number.isFinite(at)
      ? [{ name: a.name, url: a.external_urls.spotify, at }]
      : [];
  });
}

/**
 * The artists actually on rotation in the last four weeks.
 *
 * This replaces a written list of favourites on /play. A written list is a
 * claim; this is a measurement, and it is the more interesting of the two
 * precisely because it can embarrass its owner.
 *
 * Returns null rather than an empty array when it cannot answer, so the caller
 * can tell "no data" from "genuinely listened to nothing" and render nothing at
 * all instead of an empty heading. Every failure lands here: no credentials, a
 * refresh token minted before `user-top-read` was requested (which 403s), a
 * network error, or a response whose shape is not what the docs promise.
 */
export async function getTopArtists(): Promise<TopArtist[] | null> {
  const token = await accessToken(true);
  if (!token) return null;

  const res = await fetch(TOP_ARTISTS_URL, {
    headers: { Authorization: `Bearer ${token}` },
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(3000),
  });
  // A 403 here almost always means the refresh token predates the
  // `user-top-read` scope — see the note in /api/spotify/login.
  if (!res.ok) return null;

  const json = (await res.json()) as { items?: unknown };
  const items = Array.isArray(json.items) ? json.items : [];

  const artists = items
    .map((raw): TopArtist | null => {
      if (typeof raw !== "object" || raw === null) return null;
      const a = raw as Record<string, unknown>;
      if (typeof a.name !== "string" || !a.name) return null;
      const urls =
        typeof a.external_urls === "object" && a.external_urls !== null
          ? (a.external_urls as { spotify?: unknown })
          : {};

      return {
        name: a.name,
        url: typeof urls.spotify === "string" ? urls.spotify : "https://open.spotify.com",
      };
    })
    .filter((a): a is TopArtist => a !== null);

  return artists.length > 0 ? artists : null;
}
