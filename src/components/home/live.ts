'use client'

import { useEffect, useState } from 'react'

import type { InitialNowPlaying } from '@/lib/spotify'

/** responses are narrowed field by field, never cast: a changed shape must show no number */

// ── the classic GitHub light ramp, verbatim ──────────────────────────────────
export const RAMP = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39']
export const CELL_EDGE = 'rgba(27,31,35,0.06)'

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export interface Day {
  date: string
  level: number
  count: number
}

export interface Cell {
  key: string
  level: number
  /** null for padding cells, which are not real days and get no tooltip. */
  tip: string | null
}

export interface LatestPost {
  title: string
  href: string
  category: string
  date: string
  updated: string
  excerpt: string
}

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n))

function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

/** "2026-07-07" -> "jul 7" */
export function shortDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return ''
  return `${MONTHS[Number(m[2]) - 1] ?? ''} ${Number(m[3])}`
}

/** today, yesterday, N days/weeks/months/years ago, or null */
export function relativeTime(iso: string): string | null {
  if (!iso) return null
  const then = new Date(iso)
  if (Number.isNaN(then.getTime())) return null
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((midnight(new Date()) - midnight(then)) / 86_400_000)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 30) {
    const weeks = Math.floor(days / 7)
    return `${weeks} week${weeks === 1 ? '' : 's'} ago`
  }
  const months = Math.floor(days / 30)
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`
  const years = Math.floor(days / 365)
  return `${years} year${years === 1 ? '' : 's'} ago`
}

/** GitHub pads the trailing week with future dates: they are dropped before the slice to span */
export function parseDays(raw: unknown, span: number): Day[] {
  if (typeof raw !== 'object' || raw === null) return []
  const body = raw as { days?: unknown }
  if (!Array.isArray(body.days)) return []

  const cutoff = todayISO()
  const out: Day[] = []
  for (const item of body.days) {
    if (typeof item !== 'object' || item === null) continue
    const d = item as { date?: unknown; level?: unknown; count?: unknown }
    if (typeof d.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) continue
    if (d.date > cutoff) continue
    const lvl = typeof d.level === 'number' && Number.isFinite(d.level) ? Math.round(d.level) : 0
    const cnt = typeof d.count === 'number' && Number.isFinite(d.count) ? Math.round(d.count) : 0
    out.push({
      date: d.date,
      level: Math.min(4, Math.max(0, lvl)),
      count: Math.max(0, cnt),
    })
  }
  out.sort((a, b) => a.date.localeCompare(b.date))
  return out.slice(-span)
}

/** Always exactly `span` cells, so geometry never depends on the network. */
export function buildCells(days: Day[], span: number): Cell[] {
  const cells: Cell[] = []
  for (let i = days.length; i < span; i += 1) cells.push({ key: `pad-${i}`, level: 0, tip: null })
  for (const d of days) {
    cells.push({ key: d.date, level: d.level, tip: `${d.count} · ${shortDate(d.date)}` })
  }
  return cells
}

export function parsePost(raw: unknown): LatestPost | null {
  if (typeof raw !== 'object' || raw === null) return null
  const candidate = (raw as { post?: unknown }).post
  if (typeof candidate !== 'object' || candidate === null) return null
  const { title, href, category, date, updated, excerpt } = candidate as Record<string, unknown>
  if (typeof title !== 'string' || !title.trim()) return null
  if (typeof href !== 'string' || !href.trim()) return null
  return {
    title: title.trim(),
    href: href.trim(),
    category: typeof category === 'string' ? category.trim() : '',
    date: typeof date === 'string' ? date : '',
    updated: typeof updated === 'string' ? updated : '',
    excerpt: typeof excerpt === 'string' ? excerpt.trim() : '',
  }
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = () => setReduced(mq.matches)
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])
  return reduced
}

/** retry delays in ms after a refusal or failure; an empty year is accepted first time */
const CONTRIB_BACKOFF = [1200, 4000]

function refused(raw: unknown): boolean {
  return typeof raw === 'object' && raw !== null && (raw as { ok?: unknown }).ok === false
}

/** total is null until answered, and no number is shown meanwhile */
export function useContributions(span: number) {
  const [days, setDays] = useState<Day[]>([])
  const [total, setTotal] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    const controller = new AbortController()
    const timers: number[] = []

    const again = (n: number) => {
      if (n >= CONTRIB_BACKOFF.length) return
      timers.push(window.setTimeout(() => attempt(n + 1), CONTRIB_BACKOFF[n]))
    }

    const attempt = (n: number) => {
      fetch('/api/contributions', { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`http ${r.status}`))))
        .then((raw: unknown) => {
          if (!alive) return
          const window30 = parseDays(raw, span)
          if (window30.length > 0) {
            // data alongside ok: false is the route's last good answer: use it
            setDays(window30)
            setTotal(window30.reduce((sum, d) => sum + d.count, 0))
            return
          }
          if (refused(raw)) again(n)
        })
        .catch(() => {
          // An abort is an unmount, not a failure worth retrying.
          if (alive && !controller.signal.aborted) again(n)
        })
    }

    attempt(0)

    return () => {
      alive = false
      controller.abort()
      timers.forEach((t) => window.clearTimeout(t))
    }
  }, [span])

  return { days, total }
}

export interface SpotifyTrack {
  title: string
  artist: string
  url: string
  isPlaying: boolean
  /** album art URL; null when Spotify has none */
  image: string | null
  /** Position when this answer was received, ms. */
  progressMs: number
  /** Track length, ms. Zero when Spotify does not report one. */
  durationMs: number
  /** performance.now() at the moment progressMs was true: arrival less time spent in a cache */
  receivedAt: number
}

/** staleness in ms from the Age header, readable because same-origin; clamped to 60 s */
function cacheAgeMs(res: Response): number {
  const raw = res.headers.get('age')
  if (!raw) return 0
  const seconds = Number(raw)
  if (!Number.isFinite(seconds) || seconds <= 0) return 0
  return Math.min(seconds, 60) * 1000
}

/** Wall clock since the server read the seed, clamped against client skew. */
function htmlAgeMs(fetchedAt: number): number {
  const age = Date.now() - fetchedAt
  if (!Number.isFinite(age) || age <= 0) return 0
  return Math.min(age, 60_000)
}

/** The server's track, aged by however long its HTML took to reach a reader. */
function seed(initial: InitialNowPlaying | null): SpotifyTrack | null {
  if (!initial) return null
  return {
    title: initial.title,
    artist: initial.artist,
    url: initial.url,
    isPlaying: initial.isPlaying,
    image: initial.image,
    progressMs: initial.progressMs,
    durationMs: initial.durationMs,
    receivedAt: performance.now() - htmlAgeMs(initial.fetchedAt),
  }
}

/** polls every 10 s, seeded from the server render; settled latches on the first completed poll */
export function useSpotify(initial: InitialNowPlaying | null = null): {
  track: SpotifyTrack | null
  settled: boolean
} {
  const [track, setTrack] = useState<SpotifyTrack | null>(() => seed(initial))
  const [settled, setSettled] = useState(initial !== null)

  useEffect(() => {
    let alive = true
    const controller = new AbortController()

    const load = () => {
      // no-store: the browser must not hand back a position from an earlier poll
      fetch('/api/spotify/now-playing', { signal: controller.signal, cache: 'no-store' })
        .then((r) =>
          r.ok
            ? r.json().then((raw: unknown) => ({ raw, at: performance.now() - cacheAgeMs(r) }))
            : Promise.reject(new Error(`http ${r.status}`)),
        )
        .then(({ raw, at }: { raw: unknown; at: number }) => {
          if (!alive) return
          // every path below is an answer, including no track ({configured: true, track: null})
          setSettled(true)
          if (typeof raw !== 'object' || raw === null) return
          const body = raw as { configured?: unknown; track?: unknown }
          if (body.configured !== true) return
          const t = body.track
          if (typeof t !== 'object' || t === null) return
          const { title, artist, url, isPlaying, image, progressMs, durationMs } =
            t as Record<string, unknown>
          if (typeof title !== 'string' || !title.trim()) return
          const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
          setTrack({
            title: title.trim(),
            artist: typeof artist === 'string' ? artist : '',
            url: typeof url === 'string' ? url : 'https://open.spotify.com',
            isPlaying: isPlaying === true,
            image: typeof image === 'string' && image ? image : null,
            progressMs: num(progressMs),
            durationMs: num(durationMs),
            receivedAt: at,
          })
        })
        .catch(() => {
          // an abort is an unmount, not an answer: settling here would flash the column open
          if (alive && !controller.signal.aborted) setSettled(true)
        })
    }

    load()
    const id = window.setInterval(load, 10_000)
    // 4 s backstop: a hanging request must not strand the column in its blank reserved state
    const bail = window.setTimeout(() => {
      if (alive) setSettled(true)
    }, 4000)

    return () => {
      alive = false
      controller.abort()
      window.clearInterval(id)
      window.clearTimeout(bail)
    }
  }, [])

  return { track, settled }
}

/** settled goes true once the answer is known, including that there is none */
export function useLatestPost() {
  const [post, setPost] = useState<LatestPost | null>(null)
  const [settled, setSettled] = useState(false)

  useEffect(() => {
    let alive = true
    const controller = new AbortController()

    fetch('/api/latest-post', { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`http ${r.status}`))))
      .then((raw: unknown) => {
        if (!alive) return
        setPost(parsePost(raw))
        setSettled(true)
      })
      .catch(() => {
        if (alive) setSettled(true)
      })

    // Never let a hanging request strand the column in its blank reserved state.
    const bail = window.setTimeout(() => {
      if (alive) setSettled(true)
    }, 4000)

    return () => {
      alive = false
      controller.abort()
      window.clearTimeout(bail)
    }
  }, [])

  return { post, settled }
}

/** null means no position worth showing yet: no track, or a playing one not ticked since mount */
export function useElapsed(track: SpotifyTrack | null): number | null {
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    if (!track || !track.isPlaying) return
    // re-base as the poll lands, or now predates receivedAt and the clock stalls until the next tick
    setNow(performance.now())
    const id = window.setInterval(() => setNow(performance.now()), 500)
    return () => window.clearInterval(id)
  }, [track])

  if (!track) return null
  if (!track.isPlaying) return track.progressMs
  if (now === null) return null
  const elapsed = track.progressMs + Math.max(0, now - track.receivedAt)
  return track.durationMs ? Math.min(elapsed, track.durationMs) : elapsed
}
