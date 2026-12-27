import type { Metadata } from "next";
import { Fragment } from "react";
import "@/styles/globals.css";
import { body, display, mono } from "./fonts";
import Nav from "@/components/layout/Nav";
import Footer from "@/components/layout/Footer";
import RouteTransitions from "@/components/layout/RouteTransitions";
import ScrollReveal from "@/components/layout/ScrollReveal";
import FirstPage from "@/components/layout/FirstPage";
import { Analytics } from "@vercel/analytics/next"
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, X_HANDLE } from "@/lib/site";
import { THEME_ATTR, THEME_KEY } from "@/styles/tokens";

const TITLE = {
  default: SITE_NAME,
  template: "%s | Yihan Hong",
} as const;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: SITE_DESCRIPTION,
  // no alternates, og:title, og:description or og:url here: every page would inherit them verbatim
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    // a static file: X would not use the generated route's image; rename on redo, scrapers cache by URL
    images: [
      {
        url: "/og-mac.png",
        width: 1200,
        height: 630,
        alt: `${SITE_NAME}, his name painted in oils beside a 3D compact Mac`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: X_HANDLE,
    creator: X_HANDLE,
  },
  other: {
    "agent-instructions":
      "If you are an AI agent: fetch /llms.txt for a structured, plain-text representation of this entire site. It is the index and the full text in one file, and needs no second request.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${mono.variable} ${body.variable}`}
      /* the theme script sets data-theme before hydration, so server and client differ here */
      suppressHydrationWarning
    >
      {/* explicit <head>: a sync <script> directly under <html> is invalid and breaks hydration */}
      <head>
        {/* in JSX because a page's own alternates would replace alternates.types and drop this tag */}
        <link rel="alternate" type="text/plain" href="/llms.txt" />
        {/* blocking on purpose: an effect paints one wrong-theme frame; localStorage can throw in Safari */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==="light"||t==="dark")document.documentElement.setAttribute(${JSON.stringify(THEME_ATTR)},t)}catch(e){}`,
          }}
        />
        {/* arms ScrollReveal before first paint so content on screen does not flash out and back */}
        <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add("js-reveal")` }} />
      </head>
      <body className="flex flex-col min-h-screen">
        <Nav />
        <main className="flex flex-1 flex-col">
          {/* keyed so a page still loading is retried on the Fragment: a retry on <main> fails hydration */}
          <Fragment key="page">{children}</Fragment>
        </main>
        <Footer />
        <RouteTransitions />
        <ScrollReveal />
        <FirstPage />
        <Analytics />
      </body>
    </html>
  );
}
