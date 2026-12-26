import { readFile } from "fs/promises";
import path from "path";

import { ImageResponse } from "next/og";

import { getAllPosts, getPostBySlug, getWelcomePost } from "@/lib/mdx";
import { formatPostDate } from "@/lib/blogMeta";
import { publicImageSize } from "@/lib/imageSize";
import { OG_FONT, ogFonts } from "@/lib/og/fonts";
import { SITE_NAME } from "@/lib/site";
import { COLORS_LIGHT } from "@/styles/tokens";

/**
 * The share card for one post, at /writing/<slug>/opengraph-image.
 *
 * Posts get their own because the title is the thing worth showing — a link to
 * a specific post rendering the generic site card tells a reader nothing they
 * did not already know from the URL. Projects get their own the same way
 * (src/app/work/[slug]/opengraph-image.tsx); everything else keeps the
 * site card at public/og-mac.png.
 *
 * It is the top of the post page in small: the band's colour, the title in the
 * band's ink, and the post's picture beside it. Set in the real faces: the title
 * in Instrument Serif, the two small lines in Source Code Pro. See
 * src/lib/og/fonts.ts for why they need converting before Satori will take them.
 */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A piece of writing";

/**
 * Without this the route builds as ƒ (dynamic) and every scrape re-renders the
 * PNG in a function — the page's own generateStaticParams does NOT carry over
 * to a sibling image route. Declaring the params here makes each card a static
 * file written at build time. It repeats the page's list rather than importing
 * it because that one also throws on slug collisions, and a build should fail
 * on the page, once, not twice from two different files.
 */
/** Only the slugs built above exist; anything else is a 404, not a fresh render. */
export const dynamicParams = false;

export async function generateStaticParams() {
  const welcome = getWelcomePost();
  return [
    ...(welcome ? [{ slug: "welcome" }] : []),
    ...getAllPosts().map((p) => ({ slug: p.slug })),
  ];
}

/**
 * Long titles must not overflow the card, and Satori has no text measurement to
 * fit against — it will happily run a heading off the canvas. Three steps by
 * character count, tuned against the longest title currently on the site
 * ("yc startup school afterthoughts." at 32) plus headroom for one twice that.
 *
 * The sizes are larger than they would be in a sans: Instrument Serif is a
 * narrow display serif and sets appreciably smaller than General Sans at the
 * same px, which is the same reason the pages set it at text-5xl/7xl.
 */
function titleSize(title: string): number {
  if (title.length > 64) return 76;
  if (title.length > 36) return 96;
  return 124;
}

/** The same steps for the narrower column a title gets beside a picture. */
function titleSizeBeside(title: string): number {
  if (title.length > 64) return 58;
  if (title.length > 36) return 72;
  if (title.length > 20) return 92;
  return 104;
}

/** The most room a picture gets on the card. */
const PICTURE = { width: 500, height: 430 };

/** A picture under /public as a data URL at the size it is drawn, since Satori cannot read a path. */
async function picture(src: string) {
  const size = publicImageSize(src);
  if (!size) return null;
  const data = await readFile(path.join(process.cwd(), "public", src));
  const fit = Math.min(PICTURE.width / size.width, PICTURE.height / size.height);
  return {
    url: `data:image/${/\.png$/i.test(src) ? "png" : "jpeg"};base64,${data.toString("base64")}`,
    width: Math.round(size.width * fit),
    height: Math.round(size.height * fit),
  };
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  const fonts = await ogFonts();

  // notFound() is not available to an image route, and a 404 here would show a
  // broken card rather than no card. The site name is the honest fallback.
  const title = post?.title ?? SITE_NAME;
  const meta = post?.date ? formatPostDate(post.date) : "";

  // a post with no band of its own keeps the plain card
  const opener = post?.opener ?? {};
  const art = opener.art ?? post?.image;
  const shown = art ? await picture(art) : null;
  const ink = opener.color ? (opener.ink ?? "#ffffff") : COLORS_LIGHT.ink;
  const small = {
    display: "flex",
    fontFamily: OG_FONT.mono,
    letterSpacing: "0.16em",
    color: opener.color ? ink : COLORS_LIGHT.muted,
    opacity: opener.color ? 0.72 : 1,
  } as const;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 44,
          backgroundColor: opener.color ?? COLORS_LIGHT.bg,
          padding: "64px 64px 64px 72px",
          fontFamily: OG_FONT.body,
        }}
      >
        <div style={{ display: "flex", flex: 1, height: "100%", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ ...small, fontSize: 19, textTransform: "uppercase" }}>yihan.dev/writing</div>
          <div
            style={{
              display: "flex",
              fontFamily: OG_FONT.display,
              fontSize: shown ? titleSizeBeside(title) : titleSize(title),
              lineHeight: 1.02,
              letterSpacing: "-0.02em",
              color: ink,
            }}
          >
            {title}
          </div>
          <div style={{ ...small, fontSize: 21 }}>{meta}</div>
        </div>
        {shown && (
          <img src={shown.url} alt="" width={shown.width} height={shown.height} style={{ borderRadius: opener.cut ? 0 : 10 }} />
        )}
      </div>
    ),
    { ...size, fonts },
  );
}
