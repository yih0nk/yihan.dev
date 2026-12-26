import { ImageResponse } from "next/og";

import { OG_FONT, ogFonts } from "@/lib/og/fonts";
import { ogPicture } from "@/lib/og/picture";
import { getProject, projects } from "@/lib/projects";
import { SITE_NAME } from "@/lib/site";

/** The share card for one project: its opening colour, its name and line, and a still of its opening. */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Project";

/** Only the slugs below exist; anything else is a 404, not a fresh render. */
export const dynamicParams = false;

/** The page's own list does not carry over to an image route, so the cards are listed here to be built as static files. */
export async function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

/** "September to October 2026" as "sep–oct 2026". */
function when(made = ""): string {
  return made
    .split("\n")[0]
    .replace(/,$/, "")
    .replace(/\b([A-Z][a-z]{2})[a-z]+/g, "$1")
    .replace(" to ", "–")
    .toLowerCase();
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProject(slug);
  const fonts = await ogFonts();

  const title = project?.title ?? SITE_NAME;
  const still = project ? await ogPicture(project.wide ?? project.still) : null;
  const small = { display: "flex", fontFamily: OG_FONT.mono, letterSpacing: "0.16em", opacity: 0.72 } as const;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 44,
          backgroundColor: project?.color ?? "#111315",
          color: "#ffffff",
          padding: "64px 64px 64px 72px",
          fontFamily: OG_FONT.body,
        }}
      >
        <div style={{ display: "flex", flex: 1, height: "100%", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ ...small, fontSize: 19, textTransform: "uppercase" }}>yihan.dev/work</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {/* Satori cannot measure text, so a long name steps down by character count */}
            <div style={{ display: "flex", fontFamily: OG_FONT.display, fontSize: title.length > 20 ? 92 : 104, lineHeight: 1.02, letterSpacing: "-0.02em" }}>
              {title}
            </div>
            {/* one box a word, so Satori cannot break a line inside "10.1–43.9×" */}
            <div style={{ display: "flex", flexWrap: "wrap", columnGap: "0.21em", marginTop: 18, fontSize: 24, lineHeight: 1.4, color: "rgba(255,255,255,0.76)" }}>
              {(project?.line ?? "").split(" ").map((word, i) => (
                <span key={i}>{word}</span>
              ))}
            </div>
          </div>
          <div style={{ ...small, fontSize: 21 }}>{when(project?.made)}</div>
        </div>
        {still && <img src={still.url} alt="" width={still.width} height={still.height} style={{ borderRadius: 10 }} />}
      </div>
    ),
    { ...size, fonts },
  );
}
