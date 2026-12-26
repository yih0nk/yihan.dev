"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import SiteViewCounter from "@/components/ui/SiteViewCounter";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { COLORS, FONTS } from "@/styles/tokens";
import { REEL_SETTLED } from "@/components/home/reelEvent";

// the bar is fixed and does not offset <main>: each page clears --nav-h itself

// project and post pages open on a dark band, so the bar starts out white there
const DARK_TOP = /^\/(work|writing)\/[^/]+$/;
const ON_DARK = {
  "--color-ink": "#fff",
  "--color-ink-soft": "rgba(255,255,255,0.86)",
  "--color-muted": "rgba(255,255,255,0.72)",
  "--color-hairline": "rgba(255,255,255,0.14)",
} as React.CSSProperties;

const isCurrent = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/work", label: "Work" },
  { href: "/play", label: "Play" },
  { href: "/writing", label: "Writing" },
];

export default function Nav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [band, setBand] = useState<{ path: string; over: boolean } | null>(null);

  // on / the bar stays hidden until the hero's settle event, then latches; a route change resets it
  const isHome = pathname === "/";
  const [resolved, setResolved] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
      const top = document.querySelector("[data-dark-top]");
      const over = !!top && top.getBoundingClientRect().bottom > 32;
      setBand((was) => (was?.path === pathname && was.over === over ? was : { path: pathname, over }));
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [pathname]);

  // until the page is measured, go by the address so the first frame is already right
  const onDark = !menuOpen && (band?.path === pathname ? band.over : DARK_TOP.test(pathname));
  // the open menu covers the page, so the bar gives way to it and the close button stays visible
  const bar = scrolled && !menuOpen;

  useEffect(() => {
    const onSettled = () => setResolved(true);
    window.addEventListener(REEL_SETTLED, onSettled);
    return () => window.removeEventListener(REEL_SETTLED, onSettled);
  }, []);

  const hidden = isHome && !resolved;

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <>
      <header
        // inert and click-through while hidden: the hero under it is draggable, and unseen links take focus
        inert={hidden || undefined}
        className={cn(
          "fixed top-0 right-0 left-0 z-50 transition-[opacity,transform,background-color] duration-300",
          // no backdrop blur: invisible behind a 95% bar and recomputed on every scroll frame
          !bar && "bg-transparent",
          hidden && "pointer-events-none -translate-y-2 opacity-0",
        )}
        style={{
          ...(onDark ? ON_DARK : null),
          ...(bar
            ? {
                backgroundColor: onDark ? "rgba(13,14,16,0.86)" : `color-mix(in srgb, ${COLORS.bg} 95%, transparent)`,
                borderBottom: `1px solid ${COLORS.hairline}`,
              }
            : null),
        }}
      >
        <nav className="mx-auto flex h-[var(--nav-h)] max-w-[1100px] items-center justify-between px-6">
          <Link href="/" className="group flex items-center gap-2">
            <span
              className="text-[24px] leading-none"
              style={{ fontFamily: FONTS.display, color: COLORS.ink }}
            >
              yihan
            </span>
          </Link>

          <ul className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.filter((l) => l.href !== "/").map((link) => (
              <li key={link.href}>
                <NavLink href={link.href} active={isCurrent(pathname, link.href)}>
                  {link.label}
                </NavLink>
              </li>
            ))}
            <li>
              <SiteViewCounter />
            </li>
            <li className="flex items-center">
              <ThemeToggle />
            </li>
          </ul>

          {/* outside the menu on mobile: inside it, the overlay would hide the theme change */}
          <div className="flex items-center gap-1 md:hidden">
            <ThemeToggle />
            <button
              className="z-50 flex flex-col gap-1.5 p-2"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={cn(
                    "block h-0.5 w-6 transition-all duration-200",
                    menuOpen && i === 0 && "translate-y-2 rotate-45",
                    menuOpen && i === 1 && "opacity-0",
                    menuOpen && i === 2 && "-translate-y-2 -rotate-45",
                  )}
                  style={{ backgroundColor: menuOpen ? COLORS.bg : COLORS.ink }}
                />
              ))}
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 flex flex-col items-center justify-center md:hidden"
            style={{ backgroundColor: COLORS.ink }}
          >
            <ul className="flex flex-col items-center gap-8">
              {NAV_LINKS.map((link) => (
                <motion.li
                  key={link.href}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  transition={{ duration: 0.2 }}
                >
                  <Link
                    href={link.href}
                    className={cn(
                      "text-[32px] lowercase transition-opacity duration-200 hover:opacity-70",
                      isCurrent(pathname, link.href) && "underline underline-offset-[6px]",
                    )}
                    style={{ fontFamily: FONTS.display, color: COLORS.bg }}
                  >
                    {link.label}
                  </Link>
                </motion.li>
              ))}
              <motion.li
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.2 }}
                className="[&_span]:text-[12px] [&_span]:opacity-60"
              >
                <SiteViewCounter />
              </motion.li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="relative text-[15px] lowercase transition-colors duration-200 hover:text-[var(--color-ink)]"
      style={{
        fontFamily: `var(--font-body, ${FONTS.body})`,
        color: active ? COLORS.ink : COLORS.inkSoft,
      }}
    >
      {children}
      {active && (
        <span
          aria-hidden
          className="absolute -bottom-1.5 left-0 block h-px w-full"
          style={{ backgroundColor: COLORS.ink }}
        />
      )}
    </Link>
  );
}
