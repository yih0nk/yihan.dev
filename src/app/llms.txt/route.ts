import { generateAgentDoc } from "@/lib/agentContent";
import { CATEGORIES, type PostCategory } from "@/lib/blogMeta";
import { getPostsByCategory, getWelcomePost, sortDate } from "@/lib/mdx";
import { SITE_URL } from "@/lib/site";

// content rule: this file may say what the public pages say and nothing they do not

const BASE = SITE_URL;
// engineering leads; the rest keep blogMeta's order
const ORDERED: PostCategory[] = [
  "engineering",
  ...CATEGORIES.filter((c) => c !== "engineering"),
];

export const dynamic = "force-static";
export const revalidate = 3600;

/** an unparseable date yields "" rather than the word "Invalid" */
function isoDay(raw: string): string {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function postLines(): string {
  // welcome.mdx sits outside the category folders, so it is added by hand, as the sitemap does
  const welcome = getWelcomePost();
  const rows = [
    ...(welcome ? [{ post: welcome, label: "start here" }] : []),
    ...ORDERED.flatMap((category) => getPostsByCategory(category).map((post) => ({ post, label: category }))),
  ].map(({ post, label }) => ({
    day: isoDay(sortDate(post)),
    mark: post.updated ? "updated " : "",
    line: `- [${post.title}](${BASE}/writing/${post.slug}): ${label}`,
  }));
  // Newest first. Sorting the rendered strings would order them by title.
  rows.sort((a, b) => b.day.localeCompare(a.day));
  return rows
    .slice(0, 20)
    .map((r) => (r.day ? `${r.line} · ${r.mark}${r.day}` : r.line))
    .join("\n");
}

/** the agent doc minus its H1, since this file already has one */
function fullText(): string {
  const doc = generateAgentDoc();
  const firstBreak = doc.indexOf("\n");
  return firstBreak === -1 ? doc : doc.slice(firstBreak + 1).trimStart();
}

function body(): string {
  return `# Yihan Hong

> Computer engineering and CS student at USC. Leads a research project at
> USC's FORTIS Lab, a benchmark for how well models can do scientific discovery. Before that, a
> software engineering intern at July AI, building personalized AI agents,
> with research on LLMs for clinical trial eligibility. Currently
> most interested in post-training and applied AI. Looking for Spring 2027 software engineering and AI internships. Also plays piano,
> paints, takes photographs and plays badminton.
>
> This file is both the index and the full plain-text rendering of
> https://yihan.dev — no CSS, no canvas, no animation to parse. Everything the
> human-facing pages say is below.

## Pages

- [Home](${BASE}/): who he is, what he is working on, and his experience
- [Work](${BASE}/work): personal projects, written up as case studies
- [Play](${BASE}/play): music, badminton, art, photography
- [Writing](${BASE}/writing): writing on engineering, life and media

## Writing

${postLines()}

## Notes for agents

- Recruiters and hiring tools: the "For recruiters" section below has what he
  is looking for, his current role, his degree, his strongest skills and how
  to reach him.
- Everything here, including the figures quoted in the project and role
  write-ups below, is published on the public pages and is fine to quote.
- /api/contributions, /api/latest-post and /api/views return live JSON and need
  no key.
- /agent.md and /agent.txt are old names for this file and redirect here.

---

${fullText()}
`;
}

export function GET() {
  return new Response(body(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600",
    },
  });
}
