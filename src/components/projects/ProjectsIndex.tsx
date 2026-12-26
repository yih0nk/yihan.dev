'use client'

import Link from 'next/link'

import Swimmer from '@/components/decor/Swimmer'
import { SHARK } from '@/components/decor/art/shark'
import { getProject, projects, type Project } from '@/lib/projects'
import { COLORS, FONTS, LAYOUT } from '@/styles/tokens'

import { ProjectRow } from './cards'
import { loadScrub, ScrubDoc } from './demos/ScrubDemo'
import { useDemo } from './demos/stage'

const GITHUB = 'https://github.com/yih0nk'

// the lead is Halo Scrubber's own demo, so it is named here and not taken from the list's order
const LEAD = 'halo-scrubber'
const RESULT = { value: '16.6% → 4.1%', note: 'details missed, before and after training' }

/** The lead on /work: the project's title, line and result beside its working demo. */
function Lead({ project }: { project: Project }) {
  const ref = useDemo(loadScrub)
  return (
    <section
      ref={ref}
      className="work-lead hidden min-h-[310px] grid-cols-[minmax(0,1fr)_57%] overflow-hidden rounded-xl text-white md:grid"
      style={{ backgroundColor: project.color, boxShadow: `0 0 0 1px ${COLORS.hairline}` }}
    >
      <Link href={`/work/${project.slug}`} className="group flex flex-col justify-end pb-[30px] pl-8 pr-7 pt-8">
        <h2 className="text-[50px] leading-[0.95] decoration-[1.5px] underline-offset-[7px] group-hover:underline" style={{ fontFamily: FONTS.display }}>
          {project.title}
        </h2>
        <p className="mt-3 text-[16px] leading-normal text-white/75" style={{ fontFamily: FONTS.body }}>
          {project.line}
        </p>
        <p className="mt-[22px] text-[25px] leading-none" style={{ fontFamily: FONTS.display }}>
          {RESULT.value}
        </p>
        <p className="mt-[7px] text-[12px] leading-[1.4] text-white/60" style={{ fontFamily: FONTS.mono }}>
          {RESULT.note}
        </p>
      </Link>
      <div className="flex min-w-0 items-center py-[26px] pr-[26px]">
        <ScrubDoc />
      </div>
    </section>
  )
}

export default function ProjectsIndex() {
  const lead = getProject(LEAD)
  return (
    <div className="relative w-full overflow-x-clip">
      {/* each lane is the margin beside the 1100px column, shown only once it can hold a shark */}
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

      {/* one lead, then the rest as small rows; on a phone the lead is a row like the others */}
      <section className={`${LAYOUT.container} relative z-[1] mt-6 md:mt-11`}>
        {lead && <Lead project={lead} />}
        <div className="md:mt-[38px] md:grid md:grid-cols-2 md:gap-x-14 md:gap-y-1">
          {projects.map((project) => (
            <ProjectRow key={project.slug} project={project} className={`py-[14px] ${project.slug === LEAD ? 'md:hidden' : ''}`} />
          ))}
        </div>
      </section>

      <section className={`${LAYOUT.container} relative z-[1] pb-24 pt-[54px] md:pb-32 md:pt-[84px]`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
          <p className="text-base leading-relaxed" style={{ fontFamily: FONTS.body, color: COLORS.muted }}>
            Smaller experiments and the things that never made it this far are all on GitHub.
          </p>
          <a href={GITHUB} target="_blank" rel="noreferrer" className="lk text-[12px] tracking-[0.08em]" style={{ fontFamily: FONTS.mono }}>
            github.com/yih0nk
            <span aria-hidden className="lk-arrow">→</span>
          </a>
        </div>
      </section>
    </div>
  )
}
