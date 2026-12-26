// server only: the token exchange uses the client secret; never import this from a client component

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const NOW_PLAYING_URL = "https://api.spotify.com/v1/me/player/currently-playing";
const RECENT_URL = "https://api.spotify.com/v1/me/player/recently-played?limit=1";
// short_term is Spotify's rolling window of about 4 weeks
const TOP_ARTISTS_URL =
  "https://api.spotify.com/v1/me/top/artists?time_range=short_term&limit=5";

const fresh = () => ({ next: { revalidate: 10 }, signal: AbortSignal.timeout(3000) });

export interface NowPlaying {
  title: string;
  artist: string;
  album: string;
  url: string;
  image: string | null;
  /** False when nothing is playing and this is the last thing that did. */
  isPlaying: boolean;
  progressMs: number;
  /** 0 when Spotify reports no length */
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

/** cached in Next's data cache (10 min; a token lives 1 h): serverless memory is not shared */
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
    // clamped to the track length: the tonearm position derives from this and would swing off the disc
    progressMs: durationMs ? Math.max(0, Math.min(progressMs, durationMs)) : Math.max(0, progressMs),
    durationMs,
  };
}

/** what is playing, else the last track played; Spotify sends an empty 204 when nothing is */
export async function getNowPlaying(): Promise<NowPlaying | null> {
  const token = await accessToken();
  if (!token) return null;

  const headers = { Authorization: `Bearer ${token}` };

  // cached 10 s on purpose: an uncached fetch makes the homepage render dynamically on every visit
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

/** must not throw or hang: it feeds the page render; null leaves it to the client poll */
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

/** last 50 plays, Spotify's maximum; throws on failure so the caller can log the miss */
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

/** null on any failure or empty answer, so the caller renders nothing, not an empty heading */
export async function getTopArtists(): Promise<TopArtist[] | null> {
  const token = await accessToken(true);
  if (!token) return null;

  const res = await fetch(TOP_ARTISTS_URL, {
    headers: { Authorization: `Bearer ${token}` },
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(3000),
  });
  // a 403 here usually means the refresh token predates the user-top-read scope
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
