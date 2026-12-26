import { ImageResponse } from "next/og";

import { getAllPosts, getPostBySlug, getWelcomePost } from "@/lib/mdx";
import { formatPostDate } from "@/lib/blogMeta";
import { OG_FONT, ogFonts } from "@/lib/og/fonts";
import { ogPicture } from "@/lib/og/picture";
import { SITE_NAME } from "@/lib/site";
import { COLORS_LIGHT } from "@/styles/tokens";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A piece of writing";

/** the page's generateStaticParams does not reach this route; unlisted slugs 404, never render */
export const dynamicParams = false;

export async function generateStaticParams() {
  const welcome = getWelcomePost();
  return [
    ...(welcome ? [{ slug: "welcome" }] : []),
    ...getAllPosts().map((p) => ({ slug: p.slug })),
  ];
}

/** Satori cannot measure text, so long titles step down in size by character count */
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

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  const fonts = await ogFonts();

  // notFound() is not available in an image route, so an unknown slug falls back to the site name
  const title = post?.title ?? SITE_NAME;
  const meta = post?.date ? formatPostDate(post.date) : "";

  // a post with no band of its own keeps the plain card
  const opener = post?.opener ?? {};
  const art = opener.art ?? post?.image;
  const shown = art ? await ogPicture(art) : null;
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
