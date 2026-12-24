import type { Metadata } from "next";
import Link from "next/link";

import { COLORS, FONTS, LAYOUT } from "@/styles/tokens";

export const metadata: Metadata = { title: "Not found" };

const { ink: INK, bg: BG } = COLORS;

/** The loader's dog; each drawing is inked only under its own theme. */
const DOG = [
  { src: "/images/loader-dog.png", ink: "light-dark(var(--color-ink), transparent)" },
  { src: "/images/loader-dog-dark.png", ink: "light-dark(transparent, var(--color-ink))" },
];

const LINKS = [
  { href: "/work", label: "work" },
  { href: "/play", label: "play" },
  { href: "/writing", label: "writing" },
];

/** A wrong address, as an alert box from the desktop on the homepage. */
export default function NotFound() {
  return (
    <section className={`${LAYOUT.container} flex flex-1 items-center justify-center pb-24 pt-[calc(var(--nav-h)+4rem)]`}>
      <div className="w-full max-w-[480px]" style={{ border: `1px solid ${INK}`, boxShadow: `3px 3px 0 0 ${INK}`, background: BG }}>
        <div className="relative flex h-[22px] items-center px-2" style={{ borderBottom: `1px solid ${INK}` }}>
          <div className="absolute inset-x-2 top-[4px] h-[13px]" style={{ background: `repeating-linear-gradient(${INK} 0 1px, transparent 1px 3px)` }} />
          <span className="absolute left-1/2 -translate-x-1/2 px-3 text-[13px] leading-none" style={{ background: BG, fontFamily: FONTS.mono }}>
            404
          </span>
        </div>
        <div className="flex flex-col items-center px-6 pb-8 pt-9 text-center sm:px-8">
          <div aria-hidden className="relative h-[196px] w-[190px]">
            {DOG.map((d) => (
              <div
                key={d.src}
                className="absolute inset-0"
                style={{
                  background: d.ink,
                  maskImage: `url(${d.src})`,
                  WebkitMaskImage: `url(${d.src})`,
                  maskSize: "100% 100%",
                  WebkitMaskSize: "100% 100%",
                  imageRendering: "pixelated",
                }}
              />
            ))}
          </div>
          <h1 className="mt-6 text-[36px] leading-none sm:text-[42px]" style={{ fontFamily: FONTS.display }}>
            nothing here
          </h1>
          <p className="mt-3 text-base leading-relaxed" style={{ fontFamily: FONTS.body, color: COLORS.muted }}>
            This page moved, or it never existed. The dog looked.
          </p>
          <Link href="/" className="mt-7 px-6 py-2.5 text-[13px] leading-none" style={{ fontFamily: FONTS.mono, background: INK, color: BG }}>
            go home
          </Link>
          <div className="mt-4 flex gap-2 text-[13px]" style={{ fontFamily: FONTS.mono }}>
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="px-2 py-2 underline underline-offset-4" style={{ color: COLORS.inkSoft }}>
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
