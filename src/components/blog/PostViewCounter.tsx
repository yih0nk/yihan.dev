"use client";

import { useEffect, useState } from "react";
import { store, stored } from "@/lib/sessionFlag";

export default function PostViewCounter({ slug }: { slug: string }) {
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    const key = `post_visited:${slug}`;
    const alreadyCounted = stored(key);
    const method = alreadyCounted ? "GET" : "POST";
    fetch(`/api/views/blog/${slug}`, { method })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (typeof d?.views !== "number") return;
        setViews(d.views);
        if (!alreadyCounted) store(key);
      })
      .catch(() => {});
  }, [slug]);

  return <p className="tabular-nums">{views === null ? "—" : views.toLocaleString()}</p>;
}
