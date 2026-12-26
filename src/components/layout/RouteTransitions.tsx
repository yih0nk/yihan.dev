"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

// catches internal link clicks in capture, before Link, and navigates inside a view transition
type Transition = {
  ready: Promise<void>;
  finished: Promise<void>;
  updateCallbackDone: Promise<void>;
  skipTransition: () => void;
};

export default function RouteTransitions() {
  const router = useRouter();
  const pathname = usePathname();
  const settle = useRef<(() => void) | null>(null);
  const active = useRef<Transition | null>(null);

  // the new path has rendered: let the browser take its snapshot
  useLayoutEffect(() => {
    settle.current?.();
    settle.current = null;
  }, [pathname]);

  useEffect(() => {
    // during a fade every click lands on <html>; end the fade and replay the click on what is under it
    const replay = (e: MouseEvent, t: Transition) => {
      e.preventDefault();
      e.stopPropagation();
      t.skipTransition();
      const { clientX, clientY } = e;
      t.updateCallbackDone
        .catch(() => {})
        .finally(() =>
          requestAnimationFrame(() => {
            const el = document.elementFromPoint(clientX, clientY);
            if (!el || el === document.documentElement) return;
            el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX, clientY }));
          }),
        );
    };
    const onClick = (e: MouseEvent) => {
      if (active.current && e.target === document.documentElement) return replay(e, active.current);
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!("startViewTransition" in document) || document.visibilityState !== "visible") return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return; // an anchor on this page, or the page itself
      e.preventDefault();
      const href = url.pathname + url.search + url.hash;
      const t = (document as Document & { startViewTransition: (cb: () => Promise<void>) => Transition }).startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            settle.current = resolve;
            // a slow page must not freeze this one: after 700ms the fade goes ahead
            window.setTimeout(resolve, 700);
            router.push(href);
          }),
      );
      // the browser may skip the animation; the navigation still happens, so that is not an error
      for (const p of [t.ready, t.finished, t.updateCallbackDone]) p.catch(() => {});
      active.current = t;
      t.finished.catch(() => {}).finally(() => {
        if (active.current === t) active.current = null;
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
