import { NextResponse } from "next/server";
import { getSiteViews, incrementSiteViews, visitorOf } from "@/lib/redis";

// A Redis outage should cost the counter, not throw a bare 500.
const unavailable = () => NextResponse.json({ views: null }, { status: 503 });

export async function GET() {
  try {
    return NextResponse.json({ views: await getSiteViews() });
  } catch {
    return unavailable();
  }
}

export async function POST(req: Request) {
  try {
    return NextResponse.json({ views: await incrementSiteViews(visitorOf(req)) });
  } catch {
    return unavailable();
  }
}
