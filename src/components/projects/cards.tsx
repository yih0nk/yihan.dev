'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState, type PointerEvent, type ReactNode } from 'react'

import { useReducedMotion } from '@/components/home/live'
import type { Project } from '@/lib/projects'
import { COLORS, FONTS, MOTION } from '@/styles/tokens'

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

/** A row on /work: a still of the project's opening with the title and line beside it. */
export function ProjectRow({ project, className = '' }: { project: Project; className?: string }) {
  return (
    <Link href={`/work/${project.slug}`} className={`${ROW} ${className}`}>
      <span className="relative block aspect-[3/2] overflow-hidden rounded-[6px]" style={{ backgroundColor: project.color }}>
        <Image src={project.still} alt="" fill sizes="104px" className="object-cover" />
      </span>
      <span className="block">
        <h3 className={TITLE} style={{ fontFamily: FONTS.display, color: COLORS.ink }}>
          {project.title}
        </h3>
        <p className={LINE} style={{ fontFamily: FONTS.body, color: COLORS.muted }}>
          {project.line}
        </p>
      </span>
    </Link>
  )
}

/** A lead on the homepage: the picture, then the title and the line. */
export function ProjectLead({ project, className = '' }: { project: Project; className?: string }) {
  return (
    <Link href={`/work/${project.slug}`} className={`${ROW} md:flex md:flex-col md:items-stretch ${className}`} style={{ borderColor: COLORS.hairline }}>
      <Tilt>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[7px] border md:rounded-[10px]" style={frame}>
          <Cover src={project.image} sizes={LEAD_SIZES} />
        </div>
      </Tilt>
      <div className="md:mt-[18px]">
        <h3 className={`${TITLE} md:text-[32px]`} style={{ fontFamily: FONTS.display, color: COLORS.ink }}>
          {project.title}
        </h3>
        <p className={`${LINE} text-[var(--color-muted)] md:mt-[10px] md:text-[16px] md:leading-[1.55] md:text-[var(--color-ink-soft)]`} style={{ fontFamily: FONTS.body }}>
          {project.line}
        </p>
      </div>
    </Link>
  )
}
