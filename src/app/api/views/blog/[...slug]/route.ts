import { NextResponse } from "next/server";
import { getAllPosts, getWelcomePost } from "@/lib/mdx";
import { getPostViews, incrementPostViews, visitorOf } from "@/lib/redis";

// catch-all so a slash still reaches this; only real slugs count, or made-up ones would fill Redis
function postSlug(parts: string[]): string | null {
  const slug = parts.join("/");
  const known = new Set([...(getWelcomePost() ? ["welcome"] : []), ...getAllPosts().map((p) => p.slug)]);
  return known.has(slug) ? slug : null;
}

const unavailable = () => NextResponse.json({ views: null }, { status: 503 });
const unknown = () => NextResponse.json({ views: null }, { status: 404 });

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const slug = postSlug((await params).slug);
  if (!slug) return unknown();
  try {
    return NextResponse.json({ views: await getPostViews(slug) });
  } catch {
    return unavailable();
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const slug = postSlug((await params).slug);
  if (!slug) return unknown();
  try {
    return NextResponse.json({ views: await incrementPostViews(slug, visitorOf(req)) });
  } catch {
    return unavailable();
  }
}
