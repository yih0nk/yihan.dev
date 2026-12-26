import fs from "fs";
import path from "path";
import matter from "gray-matter";

// taxonomy lives in blogMeta, which has no fs, so client components can import it
import { CATEGORIES, type PostCategory } from "./blogMeta";

export { CATEGORIES, CATEGORY_DESCRIPTIONS } from "./blogMeta";
export type { PostCategory } from "./blogMeta";

const BLOG_DIR = path.join(process.cwd(), "src/content/blog");


export interface PostMeta {
  slug: string;
  title: string;
  date: string;
  updated?: string;
  excerpt: string;
  category: PostCategory | "welcome";
  image?: string;
  opener?: PostOpener;
}

/** How a post's opening band looks, from an optional `opener:` map in its frontmatter. */
export interface PostOpener {
  color?: string;   // the band
  ink?: string;     // the title on it
  art?: string;     // the picture in the band, when it is not `image`
  alt?: string;
  cut?: boolean;    // the picture is a cut-out that leans in from the right
  accent?: string;  // link colour on the dark page, when the band's own hue is not the one wanted
}

export function sortDate(post: Pick<PostMeta, "date" | "updated">): string {
  return post.updated || post.date;
}

// draft: true hides a post from every listing (filtered in getPostsByCategory); its URL still works

/** YAML parses an unquoted date to UTC midnight; String() would print the previous day in the US */
function isoDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return value ? String(value) : "";
}

function openerField(value: unknown): { opener?: PostOpener } {
  if (!value || typeof value !== "object") return {};
  const raw = value as Record<string, unknown>;
  const text = (key: "color" | "ink" | "art" | "alt" | "accent") =>
    typeof raw[key] === "string" ? { [key]: raw[key] } : {};
  return {
    opener: {
      ...text("color"),
      ...text("ink"),
      ...text("art"),
      ...text("alt"),
      ...text("accent"),
      ...(raw.cut === true ? { cut: true } : {}),
    },
  };
}

function updatedField(value: unknown): { updated?: string } {
  const updated = isoDate(value);
  return updated ? { updated } : {};
}


export function getAllPosts(): PostMeta[] {
  return CATEGORIES.flatMap((c) => getPostsByCategory(c)).sort((a, b) =>
    sortDate(a) < sortDate(b) ? 1 : -1,
  );
}

export function getCategoryCounts(): Record<PostCategory, number> {
  return Object.fromEntries(
    CATEGORIES.map((c) => [c, getPostsByCategory(c).length]),
  ) as Record<PostCategory, number>;
}

export interface Post extends PostMeta {
  content: string;
}

export function getPostsByCategory(category: PostCategory): PostMeta[] {
  const dir = path.join(BLOG_DIR, category);
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const slug = f.replace(/\.mdx$/, "");
      const raw = fs.readFileSync(path.join(dir, f), "utf-8");
      const { data } = matter(raw);
      return {
        slug,
        title: data.title ?? slug,
        date: isoDate(data.date),
        ...updatedField(data.updated),
        excerpt: data.excerpt ?? "",
        category,
        image: data.image,
        ...openerField(data.opener),
        draft: data.draft === true,
      };
    })
    .filter((p) => !p.draft)
    .sort((a, b) => (sortDate(a) < sortDate(b) ? 1 : -1));
}

/** Slugs are file names: lowercase words and dashes, never a path. */
const SLUG = /^[a-z0-9][a-z0-9-]*$/;

export function getPost(category: PostCategory, slug: string): Post | null {
  if (!SLUG.test(slug)) return null;
  const filePath = path.join(BLOG_DIR, category, `${slug}.mdx`);
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);
  return {
    slug,
    title: data.title ?? slug,
    date: isoDate(data.date),
    ...updatedField(data.updated),
    excerpt: data.excerpt ?? "",
    category,
    image: data.image,
    ...openerField(data.opener),
    content,
  };
}

/** slugs are global: the category is the folder and never reaches the URL (see duplicateSlugs) */
export function getPostBySlug(slug: string): Post | null {
  const welcome = getWelcomePost();
  if (welcome && slug === "welcome") return welcome;

  for (const category of CATEGORIES) {
    const post = getPost(category, slug);
    if (post) return post;
  }
  return null;
}

/** slugs claimed by more than one file, welcome.mdx included; generateStaticParams throws on any */
export function duplicateSlugs(): string[] {
  const seen = new Map<string, number>();
  const all = [...(getWelcomePost() ? ["welcome"] : []), ...getAllPosts().map((p) => p.slug)];
  for (const slug of all) seen.set(slug, (seen.get(slug) ?? 0) + 1);
  return [...seen.entries()].filter(([, n]) => n > 1).map(([s]) => s);
}

export function getWelcomePost(): Post | null {
  const filePath = path.join(BLOG_DIR, "welcome.mdx");
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);
  return {
    slug: "welcome",
    title: data.title ?? "welcome to my thought dumps.",
    date: isoDate(data.date),
    ...updatedField(data.updated),
    excerpt: data.excerpt ?? "",
    category: "welcome",
    image: data.image,
    ...openerField(data.opener),
    content,
  };
}
