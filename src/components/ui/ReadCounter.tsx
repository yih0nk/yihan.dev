"use client";

import { useEffect, useState } from "react";
import { store, stored } from "@/lib/sessionFlag";

/** `of` is the counter under /api/views: "blog/<slug>" or "work/<slug>" */
export default function ReadCounter({ of }: { of: string }) {
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    const key = `read:${of}`;
    const alreadyCounted = stored(key);
    const method = alreadyCounted ? "GET" : "POST";
    fetch(`/api/views/${of}`, { method })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (typeof d?.views !== "number") return;
        setViews(d.views);
        if (!alreadyCounted) store(key);
      })
      .catch(() => {});
  }, [of]);

  return <p className="tabular-nums">{views === null ? "—" : views.toLocaleString()}</p>;
}
