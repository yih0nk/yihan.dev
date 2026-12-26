// Satori cannot read woff2 and uses a variable font's default weight, so these are static 400 .ttf

import { readFile } from "fs/promises";
import path from "path";

/** read with fs: fetch(new URL(…, import.meta.url)) 500s outside the Edge runtime */
const DIR = path.join(process.cwd(), "src/lib/og/fonts");

// to regenerate: fontTools instancer, wght=400, on each -s.p.woff2 in .next/static/media
const FILES = {
  display: path.join(DIR, "InstrumentSerif-Regular.ttf"),
  body: path.join(DIR, "GeneralSans-Regular.ttf"),
  mono: path.join(DIR, "SourceCodePro-Regular.ttf"),
} as const;

/** bare family names: Satori does not take the CSS stacks in tokens.ts */
export const OG_FONT = {
  display: "Instrument Serif",
  body: "General Sans",
  mono: "Source Code Pro",
} as const;

let cached: Awaited<ReturnType<typeof load>> | null = null;

async function load() {
  const [display, body, mono] = await Promise.all([
    readFile(FILES.display),
    readFile(FILES.body),
    readFile(FILES.mono),
  ]);

  return [
    { name: OG_FONT.display, data: display, weight: 400 as const, style: "normal" as const },
    { name: OG_FONT.body, data: body, weight: 400 as const, style: "normal" as const },
    { name: OG_FONT.mono, data: mono, weight: 400 as const, style: "normal" as const },
  ];
}

export async function ogFonts() {
  cached ??= await load();
  return cached;
}
