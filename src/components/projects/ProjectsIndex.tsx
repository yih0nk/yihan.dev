'use client'

import Swimmer from '@/components/decor/Swimmer'
import { SHARK } from '@/components/decor/art/shark'
import { LEAD_COUNT, projects } from '@/lib/projects'
import { COLORS, FONTS, LAYOUT } from '@/styles/tokens'

import { ProjectLead, ProjectRow } from './cards'

const GITHUB = 'https://github.com/yih0nk'

export default function ProjectsIndex() {
  return (
    <div className="relative w-full overflow-x-clip">
      {/* ascii marks in the corners' whitespace — behind the content, never over
          the cards (header and shelf sit above on z-[1]) */}
      {/* two ascii hammerheads swimming the side margins. Each lane is exactly
          the margin beside the 1100px column, and only shown once that margin
          is wide enough to hold a shark, so they never cross the cards. */}
      <Swimmer
        art={SHARK}
        speed={46}
        phase={0.08}
        className="absolute left-0 top-[calc(var(--nav-h)+1rem)] bottom-24 z-0 hidden w-[calc((100%-1100px)/2)] min-[1560px]:block"
      />
      <Swimmer
        art={SHARK}
        headDown
        speed={38}
        phase={0.62}
        className="absolute right-0 top-[calc(var(--nav-h)+1rem)] bottom-24 z-0 hidden w-[calc((100%-1100px)/2)] min-[1560px]:block"
      />

      <header className={`${LAYOUT.container} relative z-[1] pt-[calc(var(--nav-h)+5rem)]`}>
        <h1 className="text-5xl leading-[0.95] tracking-[-0.02em] md:text-7xl" style={{ fontFamily: FONTS.display }}>
          work
        </h1>

        <p className="mt-5 text-base leading-relaxed md:mt-6 md:text-lg" style={{ fontFamily: FONTS.body, color: COLORS.muted }}>
          Personal projects: AI agents, reinforcement learning, and the
          infrastructure underneath them.
        </p>
      </header>

      {/* three across, then small rows; on a phone, one list of equal rows */}
      <section className={`${LAYOUT.container} relative z-[1] mt-8 md:mt-14`}>
        <div className="md:grid md:grid-cols-3 md:gap-6">
          {projects.slice(0, LEAD_COUNT).map((project) => (
            <ProjectLead key={project.slug} project={project} showResult className="border-t py-[15px] md:border-t-0 md:py-0" />
          ))}
        </div>
        <div className="md:mt-[52px] md:grid md:grid-cols-2 md:gap-x-12 md:border-t md:pt-3" style={{ borderColor: COLORS.hairline }}>
          {projects.slice(LEAD_COUNT).map((project) => (
            <ProjectRow
              key={project.slug}
              project={project}
              className="border-t py-[15px] md:grid-cols-[112px_minmax(0,1fr)] md:gap-x-5 md:py-[18px] md:[&:nth-child(-n+2)]:border-t-0"
            />
          ))}
        </div>
      </section>

      <section className={`${LAYOUT.container} relative z-[1] pb-24 pt-16 md:pb-32 md:pt-24`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-4 border-t pt-8" style={{ borderColor: COLORS.hairline }}>
          <p className="text-base leading-relaxed" style={{ fontFamily: FONTS.body, color: COLORS.muted }}>
            Smaller experiments and the things that never made it this far are all on GitHub.
          </p>
          <a href={GITHUB} target="_blank" rel="noreferrer" className="flex items-baseline gap-2 text-[12px] tracking-[0.08em] underline-offset-4 hover:underline" style={{ fontFamily: FONTS.mono, color: COLORS.accent }}>
            github.com/yih0nk
            <span aria-hidden>→</span>
          </a>
        </div>
      </section>
    </div>
  )
}
