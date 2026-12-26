import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import type { CSSProperties } from "react";

import PostViewCounter from "@/components/blog/PostViewCounter";
import Cols, { Fact, type PageSection } from "@/components/pages/Cols";
import NextRow from "@/components/pages/NextRow";
import JsonLd from "@/components/seo/JsonLd";
import { formatShortDate } from "@/lib/blogMeta";
import { publicImageSize } from "@/lib/imageSize";
import { duplicateSlugs, getAllPosts, getPostBySlug, getWelcomePost, type Post, type PostMeta } from "@/lib/mdx";
import { sectionId } from "@/lib/sections";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "@/styles/pages.css";

/** A post: a band of colour with its title and picture, then the writing, cut at "## " for a contents list. */

export const dynamicParams = false;

export async function generateStaticParams() {
  const collisions = duplicateSlugs();
  if (collisions.length > 0) {
    throw new Error(
      `Duplicate blog slugs: ${collisions.join(", ")}. ` +
        `Post URLs are flat (/writing/<slug>), so a slug may be claimed by only one ` +
        `file across src/content/blog and its category directories. Rename one.`,
    );
  }

  const welcome = getWelcomePost();
  return [
    ...(welcome ? [{ slug: "welcome" }] : []),
    ...getAllPosts().map((p) => ({ slug: p.slug })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  /**
   * `openGraph` carries ONLY what is genuinely article-specific. Title,
   * description and the card are left off so they inherit — a page-level
   * openGraph replaces the parent's rather than merging into it, so restating
   * the title here would silently drop the "| Yihan" template, and restating
   * nothing keeps this in step with every other page for free.
   *
   * The card still resolves, because this segment has its own
   * opengraph-image.tsx: a file in the segment attaches to that segment's
   * metadata directly, which is a different path from inheriting the root's.
   */
  return {
    title: post.title,
    description: post.excerpt || undefined,
    alternates: { canonical: `/writing/${slug}` },
    openGraph: {
      type: "article",
      publishedTime: post.date || undefined,
      authors: [SITE_URL],
    },
  };
}

/**
 * Reading time at 220 words a minute, which is the middle of the range for
 * adult silent reading of general prose. Rounded up, and never zero — "0 min
 * read" on a short post is worse than saying nothing.
 */
function readingTime(content: string) {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** The body cut at its "## " headings; the first part is whatever comes before any of them. */
function splitSections(content: string): { heading?: string; source: string }[] {
  const parts: { heading?: string; source: string }[] = [{ source: "" }];
  let fenced = false;
  for (const line of content.split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    const heading = fenced ? null : /^## (.+)$/.exec(line);
    if (heading) parts.push({ heading: heading[1].trim(), source: "" });
    else parts[parts.length - 1].source += `${line}\n`;
  }
  return parts;
}

/** The picture a post is shown with in the band and in rows: its `opener.art`, else its `image`. */
const postArt = (post: PostMeta) => post.opener?.art ?? post.image;

function Opener({ post }: { post: Post }) {
  const opener = post.opener ?? {};
  const art = postArt(post);
  const size = art ? publicImageSize(art) : null;
  const kind = !art || !size ? "plain" : opener.cut ? "cut" : "photo";
  const picture = art && size && (
    <Image
      src={art}
      alt={opener.alt ?? ""}
      width={size.width}
      height={size.height}
      sizes={kind === "cut" ? "(max-width: 767px) 470px, 640px" : "(max-width: 767px) 100vw, (max-width: 1099px) 370px, 560px"}
      priority
    />
  );
  return (
    <section
      className={`op ${kind}`}
      style={{ "--band": opener.color, "--band-ink": opener.ink } as CSSProperties}
      data-dark-top
    >
      <div className="wrap">
        {kind === "cut" && picture}
        <h1>{post.title}</h1>
        {kind === "photo" && picture}
      </div>
    </section>
  );
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const postLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt || undefined,
    url: `${SITE_URL}/writing/${slug}`,
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/writing/${slug}` },
    ...(post.date ? { datePublished: post.date, dateModified: post.updated || post.date } : {}),
    ...(post.image ? { image: `${SITE_URL}${post.image}` } : {}),
    author: {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: SITE_NAME,
      url: SITE_URL,
    },
    publisher: {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: SITE_NAME,
      url: SITE_URL,
    },
    articleSection: post.category,
  };

  const sections: PageSection[] = splitSections(post.content).map(({ heading, source }) => ({
    id: heading && sectionId(heading),
    label: heading,
    title: heading,
    body: source.trim() ? <MDXRemote source={source} /> : null,
  }));

  // the reading order is the list's: the welcome post, then newest first
  const welcome = getWelcomePost();
  const order: PostMeta[] = [...(welcome ? [welcome] : []), ...getAllPosts()];
  const next = order[(order.findIndex((p) => p.slug === slug) + 1) % order.length];

  const rail = (
    <>
      {post.date && (
        <Fact label="written">
          <p>{formatShortDate(post.date)}</p>
        </Fact>
      )}
      {post.updated && (
        <Fact label="updated">
          <p>{formatShortDate(post.updated)}</p>
        </Fact>
      )}
      <Fact label="reading time">
        <p>{readingTime(post.content)} min</p>
      </Fact>
      {post.category !== "welcome" && (
        <Fact label="in">
          <p>{post.category}</p>
        </Fact>
      )}
      <Fact label="reads">
        <PostViewCounter slug={slug} />
      </Fact>
    </>
  );

  return (
    <div
      className={post.opener?.color || post.opener?.accent ? "pg post own" : "pg post"}
      style={{ "--post-band": post.opener?.color, "--post-accent": post.opener?.accent } as CSSProperties}
    >
      <JsonLd data={postLd} />
      <Opener post={post} />
      <div className="wrap read">
        <Cols rail={rail} sections={sections} />
        {next.slug !== slug && (
          <NextRow
            back={{ href: "/writing", label: "all writing" }}
            kicker="read next"
            href={`/writing/${next.slug}`}
            title={next.title}
            line={next.excerpt}
            image={postArt(next)}
            cut={next.opener?.cut}
          />
        )}
      </div>
    </div>
  );
}
