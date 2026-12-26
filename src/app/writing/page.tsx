import type { Metadata } from "next";

import PostList from "@/components/blog/PostList";
import PaperPlanes from "@/components/decor/PaperPlanes";
import { getAllPosts, getCategoryCounts, getWelcomePost, type PostMeta } from "@/lib/mdx";
import "@/styles/pages.css";

export const metadata: Metadata = {
  title: "Writing",
  description: "Things Yihan wanted to remember, written down: life, media, engineering.",
  alternates: { canonical: "/writing" },
};

/** The pinned post without its body, which the list does not need. */
function pinned(): PostMeta | null {
  const welcome = getWelcomePost();
  if (!welcome) return null;
  const { content, ...meta } = welcome;
  void content;
  return meta;
}

export default function WritingPage() {
  return (
    <div className="pg">
      <div className="wrap hd wl relative">
        <PaperPlanes />
        <h1>writing</h1>
        <p>Things I wanted to remember, written down. Mostly late at night.</p>
        <PostList welcome={pinned()} posts={getAllPosts()} counts={getCategoryCounts()} />
      </div>
    </div>
  );
}
