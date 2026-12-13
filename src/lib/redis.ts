import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";

export const redis = Redis.fromEnv();

/**
 * One count per visitor per day. The browser's own "already counted" flag is
 * only a courtesy: a script calling the route directly never sets it, and every
 * call used to be another INCR. The IP is hashed and the marker expires in a
 * day, so nothing here identifies anyone for longer than that.
 */
const DAY = 60 * 60 * 24;

export function visitorOf(req: Request): string {
  const ip =
    (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "local";
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

async function countOnce(counter: string, visitor: string): Promise<number> {
  const first = await redis.set(`seen:${counter}:${visitor}`, 1, { nx: true, ex: DAY });
  if (first) return await redis.incr(counter);
  return (await redis.get<number>(counter)) ?? 0;
}

export async function getSiteViews(): Promise<number> {
  return (await redis.get<number>("views:site")) ?? 0;
}

export async function incrementSiteViews(visitor: string): Promise<number> {
  return countOnce("views:site", visitor);
}

export async function getPostViews(slug: string): Promise<number> {
  return (await redis.get<number>(`views:blog:${slug}`)) ?? 0;
}

export async function incrementPostViews(slug: string, visitor: string): Promise<number> {
  return countOnce(`views:blog:${slug}`, visitor);
}
