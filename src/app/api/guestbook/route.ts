import { NextResponse } from "next/server";

import { addNote, allow, check, checkEmail, listContacts, listNotes, removeNote, saveContact } from "@/lib/guestbook";

// "website" in the POST body is a honeypot: a bot that fills it gets a 200 and nothing is stored
export const dynamic = "force-dynamic";

const who = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";

/** In development the wall is in memory on this machine, so no token is needed there. */
const admin = (req: Request) => {
  const token = process.env.GUESTBOOK_ADMIN_TOKEN;
  return process.env.NODE_ENV !== "production" || (!!token && req.headers.get("authorization") === `Bearer ${token}`);
};

export async function GET(req: Request) {
  if (new URL(req.url).searchParams.has("contacts")) {
    if (!admin(req)) return new NextResponse(null, { status: 404 });
    return NextResponse.json({ contacts: await listContacts() }, { headers: { "Cache-Control": "no-store" } });
  }
  try {
    return NextResponse.json({ notes: await listNotes() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ notes: [], error: "the guest book is resting" }, { status: 503 });
  }
}

export async function POST(req: Request) {
  let body: { name?: unknown; note?: unknown; email?: unknown; website?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "that did not come through" }, { status: 400 });
  }
  if (typeof body.website === "string" && body.website.trim()) return NextResponse.json({ ok: true });
  const v = check(body.name, body.note);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 422 });
  const e = checkEmail(body.email);
  if (!e.ok) return NextResponse.json({ error: e.error }, { status: 422 });
  try {
    if (!(await allow(who(req)))) return NextResponse.json({ error: "one note a minute, five a day" }, { status: 429 });
    const saved = await addNote(v.name, v.note);
    if (saved === "duplicate") return NextResponse.json({ error: "someone already said that" }, { status: 409 });
    if (e.email) await saveContact(saved, e.email);
    return NextResponse.json({ note: saved }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "the guest book is resting, try later" }, { status: 503 });
  }
}

export async function DELETE(req: Request) {
  if (!admin(req)) return new NextResponse(null, { status: 404 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  return NextResponse.json({ removed: await removeNote(id) });
}
