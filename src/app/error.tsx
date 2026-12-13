"use client";

import Link from "next/link";

import { COLORS, FONTS, LAYOUT } from "@/styles/tokens";

/**
 * When something on a page throws. Without this the app router swaps the whole
 * site for its bare "Application error" screen; with it the nav and footer
 * stay and only the page is replaced.
 */
export default function PageError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className={`${LAYOUT.container} flex-1 pb-24 pt-[calc(var(--nav-h)+5rem)]`}>
      <h1 className="text-5xl leading-[0.95] tracking-[-0.02em] md:text-7xl" style={{ fontFamily: FONTS.display }}>
        this page broke
      </h1>
      <p className="mt-5 text-base leading-relaxed md:text-lg" style={{ fontFamily: FONTS.body, color: COLORS.muted }}>
        Something on it failed to load. Trying again usually fixes it.
      </p>
      <div className="mt-8 flex items-center gap-6 text-[13px] tracking-[0.06em]" style={{ fontFamily: FONTS.mono }}>
        <button type="button" onClick={reset} className="underline underline-offset-4" style={{ color: COLORS.accent }}>
          try again
        </button>
        <Link href="/" className="underline underline-offset-4" style={{ color: COLORS.inkSoft }}>
          go home
        </Link>
      </div>
    </section>
  );
}
