import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import Cols, { Fact } from "@/components/pages/Cols";
import NextRow from "@/components/pages/NextRow";
import { DEMOS } from "@/components/projects/demos";
import { FIGURES } from "@/components/projects/figures";
import { writeupSections } from "@/components/projects/Writeup";
import JsonLd from "@/components/seo/JsonLd";
import { getProject, projects, type Project } from "@/lib/projects";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { getWriteup } from "@/lib/writeups";
import "@/styles/pages.css";

/** A project: a dark band with a small working demo, then facts and contents beside the write-up. */

// small pictures for the "next" row where the cover would not read at 160px
const THUMBS: Record<string, string> = { "halo-scrubber": "/images/projects/halo-thumb.jpg" };

// credit that has to sit under a write-up
const NOTES: Record<string, string> = {
  holobench:
    "LEGO models from the LDraw library: X-wing by Daniel Goerner, mini AT-AT and mini shuttle by Evert-Jan Boer (CC BY 2.0). LEGO doesn’t sponsor or endorse this.",
};

const pageLine = (project: Project) => project.pageLine ?? project.line;

/**
 * The project as structured data: source code where there is a public repo,
 * a creative work where there is not, either way tied (by @id, not restated)
 * to the one Person the homepage defines, so a search engine can tie each
 * project back to him.
 */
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
    // a repo under someone else's account (a club's, a lab's) is one he
    // contributed to, not one he can claim to have authored
    [!repo || repo.startsWith("https://github.com/yih0nk/") ? "author" : "contributor"]: {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: SITE_NAME,
    },
  };
}

/** Only the slugs built above exist; anything else is a 404, not a fresh render. */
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

  /**
   * NO `openGraph` BLOCK HERE, AND THAT IS THE POINT.
   *
   * The share card is the sibling opengraph-image.tsx, which Next wires in by
   * file convention. Setting an openGraph object here, even just to say
   * `type: "article"`, replaces the inherited one wholesale and can take the
   * card's og:image with it — measured once: a project page rendered with no
   * og:image at all, and no warning anywhere.
   *
   * So the title, the description and the canonical are declared, and the
   * card comes from the file.
   */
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
