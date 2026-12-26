import { NextResponse } from "next/server";
import { CATEGORIES } from "@/lib/blogMeta";
import { getPostsByCategory, sortDate } from "@/lib/mdx";

/**
 * Newest post across every category.
 *
 * Reads the MDX already in the repo — no CMS, no external service — so the hero
 * that consumes this is factual by construction and updates the moment a post
 * is committed.
 */
export async function GET() {
  const posts = CATEGORIES.flatMap((c) => getPostsByCategory(c));
  if (!posts.length) return NextResponse.json({ post: null });

  const newest = posts
    .filter((p) => p.date)
    .sort((a, b) => +new Date(sortDate(b)) - +new Date(sortDate(a)))[0];

  if (!newest) return NextResponse.json({ post: null });

  return NextResponse.json({
    post: {
      title: newest.title,
      category: newest.category,
      slug: newest.slug,
      date: newest.date,
      updated: newest.updated,
      excerpt: newest.excerpt,
      // flat, like every post URL; the category form only works via a 308
      href: `/writing/${newest.slug}`,
    },
  });
}
