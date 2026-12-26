'use client'

import { useEffect, useRef, useState } from 'react'

import { useThemeColors } from '@/lib/useThemeColors'
import { COLORS, FONTS } from '@/styles/tokens'
import ImpastoCanvas, { fitLines, type Box, type NameLayout } from './ImpastoCanvas'
import { NAME, TAGLINE, loadFace } from './shared'

export type NameMode = 'type' | 'paint'
export type HeroLayout = NameLayout & { portrait: boolean; object: Box }

/** px, matching the homepage's content column (max-w-[1100px] px-6) below the hero */
const COLUMN = 1100
const GUTTER = 24

export function heroLayout(W: number, H: number): HeroLayout {
  // the column's left edge: the name hangs from it, so the hero and the page share one left edge
  const left = Math.max(GUTTER, (W - COLUMN) / 2 + GUTTER)
  if (W / H >= 1.15) {
    // landscape: sized from the page column, the object overrunning it by up to 30%, then centred
    const right = Math.min(W * 0.98, W - left + (W - 2 * left) * 0.3)
    const span = right - left
    const x0 = Math.max(GUTTER, (W - span) / 2)
    return {
      portrait: false,
      lines: ['yihan', 'hong'],
      lh: 1.06,
      tint: ['blue', 'ink'],
      align: 'left',
      box: { x: x0, y: H * 0.17, w: span * 0.38, h: H * 0.56 },
      object: { x: x0 + span * 0.4, y: H * 0.07, w: span * 0.6, h: H * 0.86 },
    }
  }
  // portrait or square: the name across the top, the object underneath
  const stacked = W < 560
  return {
    portrait: true,
    lines: stacked ? ['yihan', 'hong'] : [NAME],
    lh: 1.06,
    tint: stacked ? ['blue', 'ink'] : ['blue'],
    align: 'left',
    box: { x: left, y: H * 0.08, w: W - 2 * left, h: H * (stacked ? 0.25 : 0.14) },
    object: { x: 0, y: H * (stacked ? 0.39 : 0.28), w: W, h: H * (stacked ? 0.57 : 0.66) },
  }
}

/** Absolutely fills its section, under the object. Pointer-transparent. */
export function NameLayer({ mode }: { mode: NameMode }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const typeRef = useRef<HTMLCanvasElement>(null)
  const theme = useThemeColors()
  const [tag, setTag] = useState<{ x: number; y: number; size: number } | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let alive = true
    let face = ''
    const draw = () => {
      if (!alive || !face) return
      const W = host.clientWidth
      const H = host.clientHeight
      if (!W || !H) return
      const L = heroLayout(W, H)
      const probe = document.createElement('canvas').getContext('2d')!
      const fit = fitLines(probe, face, L.lines, L.box, L.lh)
      setTag({ x: L.box.x + fit.size * 0.03, y: fit.bottom + fit.size * 0.06, size: Math.max(18, Math.min(28, fit.size * 0.13)) })
      const c = typeRef.current
      if (!c) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      c.width = Math.round(W * dpr)
      c.height = Math.round(H * dpr)
      const x = c.getContext('2d')!
      x.setTransform(dpr, 0, 0, dpr, 0, 0)
      x.clearRect(0, 0, W, H)
      x.textBaseline = 'alphabetic'
      x.textAlign = L.align
      x.font = `400 ${fit.size}px ${face}`
      const ax = L.align === 'left' ? L.box.x + fit.size * 0.03 : L.box.x + L.box.w / 2
      if (L.lines.length === 1 && L.tint?.[0] === 'blue') {
        // one line: "yihan" in the accent, "hong" in ink
        const [first, ...rest] = L.lines[0].split(' ')
        const start = L.align === 'left' ? ax : ax - x.measureText(L.lines[0]).width / 2
        x.textAlign = 'left'
        x.fillStyle = theme.accent
        x.fillText(first, start, fit.baselines[0])
        x.fillStyle = theme.ink
        x.fillText(` ${rest.join(' ')}`, start + x.measureText(first).width, fit.baselines[0])
      } else
        L.lines.forEach((t, i) => {
          x.fillStyle = L.tint?.[i] === 'blue' ? theme.accent : theme.ink
          x.fillText(t, ax, fit.baselines[i])
        })
    }
    void loadFace('display').then((f) => {
      face = f
      draw()
    })
    const ro = new ResizeObserver(draw)
    ro.observe(host)
    return () => {
      alive = false
      ro.disconnect()
    }
  }, [mode, theme])

  return (
    <div ref={hostRef} aria-hidden className="pointer-events-none absolute inset-0">
      {mode === 'paint' ? (
        // a higher lamp: from over the object, far from the name, a low one throws long shadows
        <ImpastoCanvas layout={heroLayout} lampHeight={0.3} linen="paint" className="absolute inset-0 h-full w-full" />
      ) : (
        <canvas ref={typeRef} className="absolute inset-0 h-full w-full" />
      )}
      {tag && (
        <p
          className="absolute whitespace-nowrap"
          style={{ left: tag.x, top: tag.y, fontFamily: FONTS.display, fontSize: tag.size, lineHeight: 1.2, color: COLORS.inkSoft }}
        >
          {TAGLINE}
        </p>
      )}
    </div>
  )
}
