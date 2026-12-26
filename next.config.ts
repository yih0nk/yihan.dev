import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/webp"],
    // Spotify artist portraits on /play: i.scdn.co sends no CORS header, so they go through next/image
    remotePatterns: [
      { protocol: "https", hostname: "i.scdn.co", pathname: "/image/**" },
    ],
  },
  experimental: {
    optimizePackageImports: ["framer-motion"],
  },
  // the share card reads its .ttf files by path, which tracing cannot see, so they are listed here
  outputFileTracingIncludes: {
    "/writing/[slug]/opengraph-image": ["./src/lib/og/fonts/**"],
  },
  async headers() {
    return [
      // demo data and the Wrapped story page are parts of project pages, not pages to list in search
      { source: "/demos/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
  async redirects() {
    return [
      { source: "/agent.md", destination: "/llms.txt", permanent: true },
      { source: "/agent.txt", destination: "/llms.txt", permanent: true },
      {
        source: "/blog/:category(life|music|film|tech)/:slug",
        destination: "/writing/:slug",
        permanent: true,
      },
      {
        source: "/blog/:category(life|music|film|tech)",
        destination: "/writing",
        permanent: true,
      },
      { source: "/blog", destination: "/writing", permanent: true },
      { source: "/blog/:slug", destination: "/writing/:slug", permanent: true },
      { source: "/projects", destination: "/work", permanent: true },
      { source: "/projects/:slug", destination: "/work/:slug", permanent: true },
      { source: "/hobbies", destination: "/play", permanent: true },
      { source: "/about", destination: "/", permanent: true },
      { source: "/contact", destination: "/", permanent: true },
      { source: "/resume", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
