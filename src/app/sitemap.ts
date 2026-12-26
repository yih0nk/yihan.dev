import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";
import { getAllPosts, getWelcomePost, sortDate } from "@/lib/mdx";
import { projects } from "@/lib/projects";

/** lastModified only from real dates: a build timestamp would mark every URL changed each deploy */
export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ["", "/work", "/play", "/writing"].map(
    (path) => ({ url: `${SITE_URL}${path}` }),
  );

  const projectRoutes = projects.map((p) => ({
    url: `${SITE_URL}/work/${p.slug}`,
  }));

  // welcome.mdx lives outside the category directories, so it is added by hand
  const welcome = getWelcomePost();
  const postRoutes = [
    ...(welcome ? [welcome] : []),
    ...getAllPosts(),
  ].map((post) => ({
    url: `${SITE_URL}/writing/${post.slug}`,
    ...(sortDate(post) ? { lastModified: new Date(sortDate(post)) } : {}),
  }));

  return [...staticRoutes, ...projectRoutes, ...postRoutes];
}
