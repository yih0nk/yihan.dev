import { NextResponse } from "next/server";

/** GraphQL when GITHUB_TOKEN is set; the scrape fallback is throttled from datacenter IPs */
const USER = "yih0nk";
const SRC = `https://github.com/users/${USER}/contributions`;
const GRAPHQL = "https://api.github.com/graphql";

const GOOD_FOR = 1800; // seconds

// caching is done by the CDN headers below: a segment revalidate would also cache failures
export const dynamic = "force-dynamic";

interface Day {
  date: string;
  level: number;
  count: number;
}

interface Payload {
  days: Day[];
  total: number;
}

/** last answer that had data; survives only on a warm instance */
let lastGood: Payload | null = null;

/** source shows which path answered: a revoked token degrades to the scrape and looks healthy */
function ok(payload: Payload, source: "api" | "html") {
  lastGood = payload;
  return NextResponse.json(
    { ok: true, source, ...payload },
    {
      headers: {
        "Cache-Control": `public, s-maxage=${GOOD_FOR}, stale-while-revalidate=${GOOD_FOR}`,
      },
    },
  );
}

/** no-store so the CDN keeps its good copy; ok: false tells "GitHub refused" from "no commits" */
function fail() {
  const body = lastGood ?? { days: [], total: 0 };
  return NextResponse.json(
    { ok: false, source: lastGood ? "stale" : "none", ...body },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

const LEVELS: Record<string, number> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        weeks {
          contributionDays { date contributionCount contributionLevel }
        }
      }
    }
  }
}`;

/** Null on anything unexpected, so the caller can fall through to the scrape. */
async function fromApi(token: string): Promise<Payload | null> {
  const res = await fetch(GRAPHQL, {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "yihan.dev",
    },
    body: JSON.stringify({ query: QUERY, variables: { login: USER } }),
    cache: "no-store",
  });
  if (!res.ok) return null;

  // GraphQL errors arrive as a 200 with null `data`, so status proves nothing.
  const json = (await res.json()) as {
    data?: {
      user?: {
        contributionsCollection?: {
          contributionCalendar?: { weeks?: unknown };
        };
      } | null;
    };
  };
  const weeks =
    json.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks)) return null;

  const days: Day[] = [];
  for (const week of weeks) {
    if (typeof week !== "object" || week === null) continue;
    const list = (week as { contributionDays?: unknown }).contributionDays;
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      if (typeof raw !== "object" || raw === null) continue;
      const d = raw as Record<string, unknown>;
      if (typeof d.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) continue;
      const count =
        typeof d.contributionCount === "number" && Number.isFinite(d.contributionCount)
          ? Math.max(0, Math.round(d.contributionCount))
          : 0;
      const level =
        typeof d.contributionLevel === "string" ? (LEVELS[d.contributionLevel] ?? 0) : 0;
      days.push({ date: d.date, level, count });
    }
  }
  if (days.length === 0) return null;

  days.sort((a, b) => a.date.localeCompare(b.date));
  return { days, total: days.reduce((n, d) => n + d.count, 0) };
}

/** scrapes the profile fragment: data-date and data-level per cell, the count in its <tool-tip> */
async function fromHtml(): Promise<Payload | null> {
  const res = await fetch(SRC, {
    headers: {
      // GitHub serves the fragment differently to unknown agents
      "User-Agent": "Mozilla/5.0 (compatible; yihan.dev/1.0)",
      Accept: "text/html",
    },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const html = await res.text();

  const counts = new Map<string, number>();
  const tipRe =
    /<tool-tip[^>]*\bfor="([^"]+)"[^>]*>(No|[\d,]+)\s+contribution/g;
  for (let m = tipRe.exec(html); m !== null; m = tipRe.exec(html)) {
    counts.set(m[1], m[2] === "No" ? 0 : Number(m[2].replace(/,/g, "")));
  }

  const days: Day[] = [];
  const dayRe = /<td\b([^>]*\bclass="[^"]*ContributionCalendar-day[^"]*"[^>]*)>/g;
  for (let m = dayRe.exec(html); m !== null; m = dayRe.exec(html)) {
    const attrs = m[1];
    const date = /\bdata-date="([^"]+)"/.exec(attrs)?.[1];
    if (!date) continue; // padding cells carry no date
    const level = Number(/\bdata-level="(\d)"/.exec(attrs)?.[1] ?? 0);
    const id = /\bid="([^"]+)"/.exec(attrs)?.[1];
    days.push({
      date,
      level: Number.isFinite(level) ? level : 0,
      count: (id ? counts.get(id) : undefined) ?? 0,
    });
  }
  // an empty parse means changed markup or a throttle page, not a year without commits
  if (days.length === 0) return null;

  days.sort((a, b) => a.date.localeCompare(b.date));
  return { days, total: days.reduce((n, d) => n + d.count, 0) };
}

export async function GET() {
  const token = process.env.GITHUB_TOKEN;

  try {
    if (token) {
      const viaApi = await fromApi(token);
      if (viaApi) return ok(viaApi, "api");
      // A revoked token should degrade to the public path, not to an empty graph.
    }
    const viaHtml = await fromHtml();
    return viaHtml ? ok(viaHtml, "html") : fail();
  } catch {
    return fail();
  }
}
