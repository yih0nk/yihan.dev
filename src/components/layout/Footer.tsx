import Link from "next/link";

import FooterDog from "@/components/decor/FooterDog";
import { EMAIL, GITHUB_URL, LINKEDIN_URL, X_URL } from "@/lib/site";
import { COLORS, FONTS } from "@/styles/tokens";

const SOCIAL_LINKS = [
  { href: GITHUB_URL, label: "github" },
  { href: X_URL, label: "x" },
  { href: LINKEDIN_URL, label: "linkedin" },
  { href: `mailto:${EMAIL}`, label: "email" },
];

export default function Footer() {
  return (
    <footer className="mt-14 md:mt-20">
      <div className="mx-auto flex max-w-[1100px] flex-col items-center gap-6 px-6 py-8 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col items-center gap-3 md:items-start">
          <p
            className="text-[14px]"
            style={{ fontFamily: `var(--font-body, ${FONTS.body})`, color: COLORS.muted }}
          >
            © {new Date().getFullYear()} yihan hong · built with next.js and too much coffee.
          </p>

          <nav>
            <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              {SOCIAL_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    target={link.href.startsWith("http") ? "_blank" : undefined}
                    rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="text-[12px] tracking-[0.18em] uppercase transition-colors duration-200 hover:text-[var(--color-ink)] focus-visible:text-[var(--color-ink)]"
                    style={{ fontFamily: FONTS.mono, color: COLORS.muted }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <FooterDog className="self-end md:self-auto" />
      </div>
    </footer>
  );
}
