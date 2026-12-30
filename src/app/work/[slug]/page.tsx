import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import Cols, { Fact } from "@/components/pages/Cols";
import NextRow from "@/components/pages/NextRow";
import { DEMOS } from "@/components/projects/demos";
import { FIGURES } from "@/components/projects/figures";
import { writeupSections } from "@/components/projects/Writeup";
import JsonLd from "@/components/seo/JsonLd";
import ReadCounter from "@/components/ui/ReadCounter";
import { getProject, projects, type Project } from "@/lib/projects";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { getWriteup } from "@/lib/writeups";
import "@/styles/pages.css";

// small pictures for the "next" row where the cover would not read at 160px
const THUMBS: Record<string, string> = { "halo-scrubber": "/images/projects/halo-thumb.jpg" };

// credit that has to sit under a write-up
const NOTES: Record<string, string> = {
  holobench:
    "LEGO models from the LDraw library: X-wing by Daniel Goerner, mini AT-AT and mini shuttle by Evert-Jan Boer (CC BY 2.0). LEGO doesn’t sponsor or endorse this.",
};

const pageLine = (project: Project) => project.pageLine ?? project.line;

// points at the homepage's Person by "@id" instead of restating it
function projectLd(project: Project) {
  const repo = project.links?.find((l) => l.href.startsWith("https://github.com/"))?.href;
  const url = `${SITE_URL}/work/${project.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": repo ? "SoftwareSourceCode" : "CreativeWork",
    "@id": `${url}#project`,
    name: project.title,
    description: project.tagline,
    url,
    ...(repo ? { codeRepository: repo } : {}),
    ...(project.image ? { image: `${SITE_URL}${project.image}` } : {}),
    keywords: project.tags.join(", "),
    sameAs: project.links?.map((l) => l.href) ?? [],
    // a repo under another account (a club's, a lab's) is a contribution, not authorship
    [!repo || repo.startsWith("https://github.com/yih0nk/") ? "author" : "contributor"]: {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: SITE_NAME,
    },
  };
}

/** only the slugs from generateStaticParams exist; anything else is a 404, not a fresh render */
export const dynamicParams = false;

export async function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};

  // no openGraph block: it replaces the inherited one and drops og:image from opengraph-image.tsx
  return {
    title: project.title,
    description: project.tagline,
    alternates: { canonical: `/work/${slug}` },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const Demo = DEMOS[slug];
  const next = projects[(projects.indexOf(project) + 1) % projects.length];
  const sections = writeupSections(getWriteup(slug), FIGURES[slug] ?? {});

  const rail = (
    <>
      {project.made && (
        <Fact label="made">
          <p style={{ whiteSpace: "pre-line" }}>{project.made}</p>
        </Fact>
      )}
      {project.madeFor && (
        <Fact label="for">
          <p>{project.madeFor}</p>
        </Fact>
      )}
      {project.links && project.links.length > 0 && (
        <Fact label="open it">
          {project.links.map((link) => (
            <a key={link.href} className="ln" href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label.toLowerCase()}
              <span aria-hidden className="lk-arrow">→</span>
            </a>
          ))}
        </Fact>
      )}
      <Fact label="tech">
        <p className="st">{project.tags.slice(0, 6).join(", ")}</p>
      </Fact>
      <Fact label="reads">
        <ReadCounter of={`work/${slug}`} />
      </Fact>
    </>
  );

  return (
    <div className={`pg wk-${slug}`} style={{ "--st": project.color } as CSSProperties}>
      <JsonLd data={projectLd(project)} />
      <Demo title={project.title} line={pageLine(project)} />
      <div className="wrap read">
        <Cols rail={rail} sections={sections} end={NOTES[slug] && <p className="note">{NOTES[slug]}</p>} />
        <NextRow
          back={{ href: "/work", label: "all work" }}
          kicker="next"
          href={`/work/${next.slug}`}
          title={next.title}
          line={pageLine(next)}
          image={THUMBS[next.slug] ?? next.image}
        />
      </div>
    </div>
  );
}
