import { NextResponse } from "next/server";
import { getProject } from "@/lib/projects";
import { getWorkViews, incrementWorkViews, visitorOf } from "@/lib/redis";

const unavailable = () => NextResponse.json({ views: null }, { status: 503 });
const unknown = () => NextResponse.json({ views: null }, { status: 404 });

type Ctx = { params: Promise<{ slug: string }> };

// only listed projects count, or made-up slugs would fill Redis
export async function GET(_req: Request, { params }: Ctx) {
  const { slug } = await params;
  if (!getProject(slug)) return unknown();
  try {
    return NextResponse.json({ views: await getWorkViews(slug) });
  } catch {
    return unavailable();
  }
}

export async function POST(req: Request, { params }: Ctx) {
  const { slug } = await params;
  if (!getProject(slug)) return unknown();
  try {
    return NextResponse.json({ views: await incrementWorkViews(slug, visitorOf(req)) });
  } catch {
    return unavailable();
  }
}
