'use client'

import { useEffect, useRef, useState } from 'react'

import { useThemeColors } from '@/lib/useThemeColors'
import { COLORS_DARK, FONTS, MOTION } from '@/styles/tokens'

import { DOG } from './art/dog'

/**
 * The golden retriever that sits in the footer.
 *
 * Tone comes from two places at once: the glyph (light `;:` through dense `&@`)
 * and the glyph's ink. At 6px the glyph shapes alone all read as the same grey,
 * so every cell also gets its own ink strength from its density: the light fur
 * fades back and the dark patches (eye, ear, nose) stand out.
 *
 * The fur is always moving at the level of the characters: a band of denser
 * fur sweeps through it diagonally like wind, and random interior cells jump
 * two to four places up or down the ramp and drift back. Both get stronger on
 * hover, when a thought bubble comes up over its head. The outline never
 * changes and the box never moves: the drawing is a fixed grid of cells, only
 * interior cells (inked on all four sides) are ever touched, and nothing is
 * re-centred.
 *
 * The shimmer runs on rAF, so it stops in a background tab on its own, and it
 * also stops while the footer is off-screen. Under prefers-reduced-motion the
 * fur stays still and the bubble just fades in.
 */

const RAMP = ' .,:;irsXA253hMHGS#9B&@'
const FONT_PX = 6
const LINE_H = 5
/**
 * Resting shimmer, and the livelier one on hover: ms between ticks, random
 * cells nudged per tick, and how strong the passing ripple is (ramp steps).
 */
const IDLE = { tick: 60, nudges: 14, ripple: 3 }
const AWAKE = { tick: 45, nudges: 34, ripple: 5 }
/** Chance a nudged cell settles back to its own glyph each tick. */
const SETTLE = 0.18
/** The ripple: a diagonal band that sweeps through the fur, like wind. */
const RIPPLE_K = 0.55
const RIPPLE_SPEED = 3.2

const ROWS = DOG.split('\n')
const COLS = Math.max(...ROWS.map((r) => r.length))
const BASE = ROWS.map((r) => [...r.padEnd(COLS)].map((ch) => Math.max(0, RAMP.indexOf(ch))))

/**
 * Ink strength (alpha) for a ramp index: light fur ~22%, the densest cells ~96% in the
 * light theme; 26 to 78% in the dark one, where the tones are inverted (see
 * DARK_FLOOR) and the brightest cells are the pale fur.
 */
const alpha = (d: number, dark: boolean) => {
  const t = (d / (RAMP.length - 1)) ** 1.3
  return (dark ? 26 + 52 * t : 22 + 74 * t) / 100
}

/**
 * The drawing is dark ink on white at heart. With light ink, dense would mean
 * bright and the dog would read as a photo negative, its shadows glowing. So in
 * the dark theme the interior is drawn inverted, pale fur bright and shadow
 * dim, with a floor of `A` so the shaded side of the head never drops into the
 * page. Edge cells keep their own light glyphs, or the outline becomes a rim.
 */
const DARK_FLOOR = RAMP.indexOf('A')

/**
 * Glyphs can spill past their 5px row (the face is 6px); the canvas keeps this
 * much room above and below the grid so the top and bottom rows are not cut.
 */
const PAD = 2

/**
 * It is drawn on a canvas, not as a grid of text. As 1,064 spans, every tick
 * of the shimmer re-laid out and repainted the whole block: a steady 60ms of
 * main-thread work each second the footer was on screen, which is what a
 * scroll competes with. Each tone is drawn once into a strip of glyphs, and a
 * tick is one clear and a copy per inked cell.
 */
export default function FooterDog({ className = '' }: { className?: string }) {
  const artRef = useRef<HTMLCanvasElement | null>(null)
  const [awake, setAwake] = useState(false)
  const awakeRef = useRef(false)
  awakeRef.current = awake

  // The tones depend on the theme (see DARK_FLOOR), so every cell is
  // repainted when it changes.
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
    // interior only: a cell at the silhouette's edge that changes reads as the
    // outline breaking, not as fur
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

    // ── drawing ───────────────────────────────────────────────────────────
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

  // The bubble grows out of the head: the small circle first, then the larger
  // one, then the bubble itself, each easing up from a little below and a
  // little smaller. On the way out they all go at once.
  const bit = (delay: number) => ({
    // Tailwind 4's translate-y-* and scale-* set the standalone `translate`
    // and `scale` properties, not `transform`
    transitionProperty: 'opacity, translate, scale',
    transitionDuration: '420ms',
    transitionTimingFunction: MOTION.ease,
    transitionDelay: awake ? `${delay}ms` : '0ms',
  })
/**
 * The bubble rises and fades; it does NOT scale. A scaled-up element is
 * rasterised at its small size and stretched, so the text came in blurry and
 * only sharpened when the transition ended. The dots have no text, so they keep
 * their grow.
 */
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
        {/* the trail of little thought circles, down toward the head */}
        <span className={`mr-10 mt-1 block h-[6px] w-[6px] rounded-full ${shownDot}`} style={{ ...bit(70), ...dot }} />
        <span className={`mr-8 mt-0.5 block h-[4px] w-[4px] rounded-full ${shownDot}`} style={{ ...bit(0), ...dot }} />
      </div>
      <canvas
        ref={artRef}
        aria-hidden
        className="block"
        style={{
          overflowAnchor: 'none',
          // the box is the grid's (COLS ch by ROWS lines, as the text was), with
          // PAD more above and below for the glyphs that spill out of it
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
