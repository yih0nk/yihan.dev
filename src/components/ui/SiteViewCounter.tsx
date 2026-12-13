"use client";

import { useEffect, useState } from "react";
import { store, stored } from "@/lib/sessionFlag";

function formatViews(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return n.toString();
}

export default function SiteViewCounter() {
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    // Storage can throw (cookies blocked) and the route can fail; neither may
    // take the page down, since this sits in the nav on every page.
    const alreadyCounted = stored("site_visited");
    const method = alreadyCounted ? "GET" : "POST";
    fetch("/api/views", { method })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (typeof d?.views !== "number") return;
        setViews(d.views);
        if (!alreadyCounted) store("site_visited");
      })
      .catch(() => {});
  }, []);

  if (views === null) return null;

  return (
    <span
      className="text-[12px] tabular-nums select-none"
      style={{ fontFamily: "var(--font-mono)", color: "var(--color-muted)" }}
      title={`${views.toLocaleString()} total site visits`}
    >
      {formatViews(views)} visits
    </span>
  );
}
