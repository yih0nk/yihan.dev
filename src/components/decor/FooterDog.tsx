'use client'

import { useEffect, useRef, useState } from 'react'

import { useThemeColors } from '@/lib/useThemeColors'
import { COLORS_DARK, FONTS, MOTION } from '@/styles/tokens'

import { DOG } from './art/dog'

const RAMP = ' .,:;irsXA253hMHGS#9B&@'
const FONT_PX = 6
const LINE_H = 5
/** tick: ms between ticks; nudges: random cells per tick; ripple: strength in ramp steps */
const IDLE = { tick: 60, nudges: 14, ripple: 3 }
const AWAKE = { tick: 45, nudges: 34, ripple: 5 }
/** Chance a nudged cell settles back to its own glyph each tick. */
const SETTLE = 0.18
const RIPPLE_K = 0.55
const RIPPLE_SPEED = 3.2

const ROWS = DOG.split('\n')
const COLS = Math.max(...ROWS.map((r) => r.length))
const BASE = ROWS.map((r) => [...r.padEnd(COLS)].map((ch) => Math.max(0, RAMP.indexOf(ch))))

/** ink alpha for a ramp index */
const alpha = (d: number, dark: boolean) => {
  const t = (d / (RAMP.length - 1)) ** 1.3
  return (dark ? 26 + 52 * t : 22 + 74 * t) / 100
}

/** dark theme: interior tones are inverted, floored at A so shadow never sinks into the page */
const DARK_FLOOR = RAMP.indexOf('A')

/** px above and below the grid: 6px glyphs spill past their 5px rows */
const PAD = 2

/** a canvas, not a grid of spans: 1,064 spans re-laid out the whole block on every shimmer tick */
export default function FooterDog({ className = '' }: { className?: string }) {
  const artRef = useRef<HTMLCanvasElement | null>(null)
  const [awake, setAwake] = useState(false)
  const awakeRef = useRef(false)
  awakeRef.current = awake

  const colors = useThemeColors()
  const dark = colors.bg === COLORS_DARK.bg
  const inkColor = colors.ink

  useEffect(() => {
    const canvas = artRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const top = RAMP.length - 1
    const inked = (r: number, c: number) => r >= 0 && r < BASE.length && c >= 0 && c < COLS && BASE[r][c] > 0
    const baseAt = (i: number) => BASE[Math.floor(i / COLS)][i % COLS]
    const inverted = (d: number) => Math.max(DARK_FLOOR, top + 1 - d)
    // interior only: a changing edge cell reads as the outline breaking, not as fur
    const interior: number[] = []
    BASE.forEach((row, r) =>
      row.forEach((d, c) => {
        if (d >= 1 && inked(r - 1, c) && inked(r + 1, c) && inked(r, c - 1) && inked(r, c + 1)) interior.push(r * COLS + c)
      }),
    )
    /** The resting tone of an interior cell in the current theme. */
    const toneAt = (i: number) => (dark ? inverted(baseAt(i)) : baseAt(i))
    // what every cell shows: edges keep their own glyph, the interior moves
    const grid = new Uint8Array(BASE.length * COLS)
    for (let i = 0; i < grid.length; i++) grid[i] = baseAt(i)
    for (const i of interior) grid[i] = toneAt(i)

    const strip = document.createElement('canvas')
    const sctx = strip.getContext('2d')
    let ready = false
    let dpr = 1
    let cw = 0 // a cell's width in device px
    let slotW = 0
    let slotH = 0
    let lift = 0 // the slot's top above the baseline, device px
    let baseline = 0 // the first row's baseline, device px from the canvas top
    const draw = () => {
      if (!ready) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      for (let i = 0; i < grid.length; i++) {
        const d = grid[i]
        if (!d) continue
        const r = Math.floor(i / COLS)
        const c = i % COLS
        ctx.drawImage(strip, d * slotW, 0, slotW, slotH, Math.round(c * cw), Math.round(baseline + r * LINE_H * dpr - lift), slotW, slotH)
      }
    }
    /** Size the canvas to its box and draw one glyph per tone into the strip. */
    const setup = () => {
      const box = canvas.getBoundingClientRect()
      if (!box.width || !sctx) return
      dpr = window.devicePixelRatio || 1
      canvas.width = Math.round(box.width * dpr)
      canvas.height = Math.round(box.height * dpr)
      cw = (box.width * dpr) / COLS
      const font = `${FONT_PX * dpr}px ${getComputedStyle(canvas).fontFamily}`
      sctx.font = font
      const m = sctx.measureText('M')
      const asc = m.fontBoundingBoxAscent
      const desc = m.fontBoundingBoxDescent
      slotW = Math.ceil(cw) + 2
      slotH = Math.ceil(asc + desc) + 2
      lift = 1 + Math.round(asc)
      // where a line box of LINE_H puts the baseline (the half-leading is negative)
      baseline = PAD * dpr + (LINE_H * dpr - (asc + desc)) / 2 + asc
      strip.width = slotW * RAMP.length
      strip.height = slotH
      sctx.font = font
      sctx.textBaseline = 'alphabetic'
      sctx.fillStyle = inkColor
      for (let d = 1; d <= top; d++) {
        sctx.globalAlpha = alpha(d, dark)
        sctx.fillText(RAMP[d], d * slotW, lift)
      }
      ready = true
      draw()
    }
    const ro = new ResizeObserver(setup)
    ro.observe(canvas)
    // the face is not there until it has loaded; draw again once it is
    void document.fonts.load(`${FONT_PX}px ${getComputedStyle(canvas).fontFamily}`).then(setup, setup)

    const rest = () => {
      for (const i of interior) grid[i] = toneAt(i)
      draw()
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return () => ro.disconnect()
    }

    let visible = false
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
    })
    io.observe(canvas)

    const nudged = new Map<number, number>()
    let raf = 0
    let last = 0
    const frame = (now: number) => {
      const mode = awakeRef.current ? AWAKE : IDLE
      if (visible && ready && now - last >= mode.tick) {
        last = now
        for (const i of [...nudged.keys()]) if (Math.random() < SETTLE) nudged.delete(i)
        for (let k = 0; k < mode.nudges; k++) {
          const i = interior[Math.floor(Math.random() * interior.length)]
          const size = 2 + Math.floor(Math.random() * 3)
          nudged.set(i, Math.random() < 0.5 ? -size : size)
        }
        // a band of denser fur sweeps diagonally through the dog, then around
        const phase = (now / 1000) * RIPPLE_SPEED
        for (const i of interior) {
          const r = Math.floor(i / COLS)
          const c = i % COLS
          const wave = Math.sin(RIPPLE_K * (r + c * 0.6) - phase)
          const ripple = wave > 0.6 ? Math.round(mode.ripple * (wave - 0.6) / 0.4) : 0
          const d = toneAt(i) + ripple + (nudged.get(i) ?? 0)
          grid[i] = Math.max(1, Math.min(top, d))
        }
        draw()
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      rest()
    }
  }, [dark, inkColor])

  // staggered in by delay (small circle, larger one, bubble); out, they all go at once
  const bit = (delay: number) => ({
    // Tailwind 4's translate-y-* and scale-* set the standalone translate and scale, not transform
    transitionProperty: 'opacity, translate, scale',
    transitionDuration: '420ms',
    transitionTimingFunction: MOTION.ease,
    transitionDelay: awake ? `${delay}ms` : '0ms',
  })
  // the bubble does not scale: scaled text is rasterised small and stretched, so it blurs
  const shown = awake ? 'opacity-100' : 'opacity-0 motion-safe:translate-y-1'
  const shownDot = awake ? 'opacity-100' : 'opacity-0 motion-safe:translate-y-1 motion-safe:scale-90'
  const dot = { border: '1px solid var(--color-hairline)', background: 'var(--color-bg)' }

  return (
    <div
      className={`relative select-none ${className}`}
      onPointerEnter={() => setAwake(true)}
      onPointerLeave={() => setAwake(false)}
      style={{ overflowAnchor: 'none' }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-full right-0 z-10 mb-1 flex flex-col items-end"
        style={{ overflowAnchor: 'none' }}
      >
        <p
          className={`origin-bottom-right whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] ${shown}`}
          style={{
            ...bit(140),
            fontFamily: FONTS.body,
            color: 'var(--color-ink)',
            background: 'var(--color-bg)',
            border: '1px solid var(--color-hairline)',
          }}
        >
          welcome to yihan&apos;s website :&apos;)
        </p>
        <span className={`mr-10 mt-1 block h-[6px] w-[6px] rounded-full ${shownDot}`} style={{ ...bit(70), ...dot }} />
        <span className={`mr-8 mt-0.5 block h-[4px] w-[4px] rounded-full ${shownDot}`} style={{ ...bit(0), ...dot }} />
      </div>
      <canvas
        ref={artRef}
        aria-hidden
        className="block"
        style={{
          overflowAnchor: 'none',
          // the grid's box, plus PAD above and below for glyphs that spill out
          width: `${COLS}ch`,
          height: `${BASE.length * LINE_H + 2 * PAD}px`,
          margin: `-${PAD}px 0`,
          fontFamily: FONTS.mono,
          fontSize: `${FONT_PX}px`,
        }}
      />
    </div>
  )
}
