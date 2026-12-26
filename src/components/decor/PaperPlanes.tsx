'use client'

import { useEffect, useRef, useState } from 'react'

import { COLORS } from '@/styles/tokens'

import { PLANE } from './art/plane'

const COLS = 44
const ROWS = 52
/** screen pixels per cell */
const CELL = 2
/** the heading a plane rests at */
const REST = 1
const LOOP_MS = 2000
/** the loop's radius across and down, in px */
const RX = 40
const RY = 37

/** every run of one kind of cell in a frame, as rects one cell high */
const runs = (frame: string, cell: string) => {
  let d = ''
  frame.split('\n').forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== cell) continue
      const x0 = x
      while (row[x + 1] === cell) x++
      d += `M${x0} ${y}h${x - x0 + 1}v1h-${x - x0 + 1}z`
    }
  })
  return d
}
const FRAMES = PLANE.map((f) => ({ line: runs(f, '#'), lit: runs(f, '.'), shade: runs(f, 'o') }))

/** the middle of the margin beside the 1100px column, less the room the sprite needs */
const MARGIN = 'calc(100% + (100vw - 1100px) / 4 - 29px)'

function Plane({ top, flip = false }: { top: number; flip?: boolean }) {
  const [heading, setHeading] = useState(REST)
  const moveRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef(0)
  const busyRef = useRef(false)

  useEffect(() => () => cancelAnimationFrame(rafRef.current), [])

  /** one loop, a frame for each heading, and back to rest */
  const fly = () => {
    const move = moveRef.current
    if (!move || busyRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    busyRef.current = true
    const turn = (Math.PI * 2) / FRAMES.length
    const a0 = turn * REST
    const t0 = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - t0) / LOOP_MS)
      const eased = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)
      const a = a0 + Math.PI * 2 * eased
      if (t < 1) {
        move.style.transform = `translate(${Math.round(RX * (Math.sin(a) - Math.sin(a0)))}px, ${Math.round(RY * (Math.cos(a) - Math.cos(a0)))}px)`
        setHeading(Math.round(a / turn) % FRAMES.length)
        rafRef.current = requestAnimationFrame(step)
      } else {
        move.style.transform = ''
        setHeading(REST)
        busyRef.current = false
      }
    }
    rafRef.current = requestAnimationFrame(step)
  }

  const frame = FRAMES[heading]
  return (
    <div
      aria-hidden
      onPointerEnter={fly}
      className={`absolute hidden min-[1400px]:block ${flip ? '-scale-x-100' : ''}`}
      style={{ top, [flip ? 'right' : 'left']: MARGIN, color: COLORS.ink }}
    >
      <div ref={moveRef}>
        <svg viewBox={`0 0 ${COLS} ${ROWS}`} width={COLS * CELL} height={ROWS * CELL} shapeRendering="crispEdges" className="block">
          <path d={frame.lit} style={{ fill: `light-dark(${COLORS.bg}, ${COLORS.ink})` }} />
          <path d={frame.shade} style={{ fill: `light-dark(${COLORS.ink}, ${COLORS.bg})` }} />
          <path d={frame.line} fill="currentColor" />
        </svg>
      </div>
    </div>
  )
}

/** Two paper planes in the margins of the 1100px column: still until pointed at, then each flies one loop. */
export default function PaperPlanes() {
  return (
    <>
      <Plane top={250} />
      <Plane top={640} flip />
    </>
  )
}
