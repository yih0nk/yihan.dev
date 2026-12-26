'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState, type PointerEvent, type ReactNode } from 'react'

import { useReducedMotion } from '@/components/home/live'
import type { Project } from '@/lib/projects'
import { COLORS, FONTS, MOTION } from '@/styles/tokens'

/** One line per project, written for this size; `tagline` is too long for it. */
const LINES: Record<string, string> = {
  'halo-scrubber': 'A small model that takes the private details out of a document before you share it.',
  'fast-mafft': 'A DNA and protein alignment tool, 10.1–43.9× faster with the same output.',
  rewardsmith: 'Type a robot behavior in plain English, get a trained policy.',
  universe: 'A benchmark where models get a sky of unlabeled lights and have to find the planets.',
  trove: 'Stock tracking, ordering and demand forecasts for 5+ cafes.',
  'claude-code-wrapped': 'Your year in Claude Code, as an animated story and three cards to post.',
  holobench: 'Build LEGO in 3D with your bare hands and a camera.',
  'robotaxi-simulation': 'Two ride-hailing fleets learn pricing across 70 Manhattan taxi zones.',
  'rocket-robot': 'A balancing robot built from scratch, with policies trained in simulation.',
  // shelved in projects.ts; kept so they can come straight back
  hivemind: 'A Prometheus alert becomes a root-caused pull request.',
  'job-hunt-agent': 'Watches job sources, scores each role, tailors it, and stops at the submit button.',
}

/** What came out of it, under the leads on /work. */
const RESULTS: Record<string, { value: string; note: string }> = {
  'halo-scrubber': { value: '16.6% → 4.1%', note: 'details missed, before and after training' },
  'fast-mafft': { value: '42 minutes → 72 seconds', note: 'the largest RNA set, on 32 cores' },
  universe: { value: '50 planetary systems', note: 'randomly generated, so nothing to look up' },
}

const ROW = 'group grid grid-cols-[104px_minmax(0,1fr)] items-center gap-x-[18px]'
const TITLE = 'text-[23px] leading-none underline-offset-[5px] decoration-1 group-hover:underline'
const LINE = 'mt-[6px] text-[14px] leading-[1.45]'
const LEAD_SIZES = '(max-width: 767px) 104px, (max-width: 1100px) 32vw, 340px'

const MAX_TILT = 7

/** Tips toward the mouse. Never on touch, where a scroll would set it off. */
function Tilt({ className, children }: { className?: string; children: ReactNode }) {
  const still = useReducedMotion()
  const [tilt, setTilt] = useState('')
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (still || e.pointerType !== 'mouse' || window.innerWidth < 768) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    setTilt(`perspective(1200px) rotateY(${x * MAX_TILT}deg) rotateX(${-y * MAX_TILT}deg)`)
  }
  return (
    <div
      onPointerMove={onMove}
      onPointerLeave={() => setTilt('')}
      className={className}
      style={{ transform: tilt, transition: `transform 500ms ${MOTION.ease}` }}
    >
      {children}
    </div>
  )
}

function Cover({ src, sizes }: { src?: string; sizes: string }) {
  return src ? <Image src={src} alt="" fill sizes={sizes} className="object-cover" /> : null
}

const frame = { borderColor: COLORS.hairline, backgroundColor: COLORS.surface }

/** A small picture with the title and line beside it. */
export function ProjectRow({ project, className = '' }: { project: Project; className?: string }) {
  return (
    <Link href={`/work/${project.slug}`} className={`${ROW} ${className}`} style={{ borderColor: COLORS.hairline }}>
      <span className="relative block aspect-[4/3] overflow-hidden rounded-[7px] border" style={frame}>
        <Cover src={project.image} sizes="112px" />
      </span>
      <span className="block">
        <h3 className={TITLE} style={{ fontFamily: FONTS.display, color: COLORS.ink }}>
          {project.title}
        </h3>
        <p className={`${LINE} md:text-[15px]`} style={{ fontFamily: FONTS.body, color: COLORS.muted }}>
          {LINES[project.slug]}
        </p>
      </span>
    </Link>
  )
}

/** A lead: the picture, then the title and the line, and on /work the result. */
export function ProjectLead({ project, showResult = false, className = '' }: { project: Project; showResult?: boolean; className?: string }) {
  const result = showResult ? RESULTS[project.slug] : undefined
  return (
    <Link href={`/work/${project.slug}`} className={`${ROW} md:flex md:flex-col md:items-stretch ${className}`} style={{ borderColor: COLORS.hairline }}>
      <Tilt>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[7px] border md:rounded-[10px]" style={frame}>
          <Cover src={project.image} sizes={LEAD_SIZES} />
        </div>
      </Tilt>
      <div className="md:mt-[18px] md:flex md:flex-1 md:flex-col">
        <h3 className={`${TITLE} md:text-[32px]`} style={{ fontFamily: FONTS.display, color: COLORS.ink }}>
          {project.title}
        </h3>
        <p className={`${LINE} text-[var(--color-muted)] md:mt-[10px] md:text-[16px] md:leading-[1.55] md:text-[var(--color-ink-soft)]`} style={{ fontFamily: FONTS.body }}>
          {LINES[project.slug]}
        </p>
        {result ? (
          <div className="hidden pt-5 md:mt-auto md:block">
            <p className="text-[21px] leading-[1.1] lg:text-[26px]" style={{ fontFamily: FONTS.display, color: COLORS.ink }}>
              {result.value}
            </p>
            <p className="mt-[7px] text-[12px] leading-[1.4]" style={{ fontFamily: FONTS.mono, color: COLORS.muted }}>
              {result.note}
            </p>
          </div>
        ) : null}
      </div>
    </Link>
  )
}
