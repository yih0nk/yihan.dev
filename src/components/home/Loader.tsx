'use client'

import { Cutive_Mono, Young_Serif } from 'next/font/google'
import { useEffect, useState } from 'react'

import { holdScroll } from '@/components/layout/SmoothScroll'
import { COLORS } from '@/styles/tokens'

/**
 * The loader's own two faces, declared here so only the homepage loads them:
 * a warm serif for the name and a typewriter mono for the labels.
 */
const serif = Young_Serif({ subsets: ['latin'], weight: '400', display: 'swap', fallback: ['Georgia', 'serif'] })
const mono = Cutive_Mono({ subsets: ['latin'], weight: '400', display: 'swap', fallback: ['ui-monospace', 'Menlo', 'monospace'] })

const { ink: INK, bg: BG } = COLORS

/** The dog's pixels (scripts/make-loader-dog.py), and the size they are drawn at. */
const DOG_W = 190
const DOG_H = 196
/** The dark theme has its own drawing, so each is inked only under its theme. */
const DOG = [
  { src: '/images/loader-dog.png', ink: 'light-dark(var(--color-ink), transparent)' },
  { src: '/images/loader-dog-dark.png', ink: 'light-dark(transparent, var(--color-ink))' },
]

/** Set once this tab has loaded the homepage: coming back to it by a link goes straight in. */
let loaded = false

/** How long it holds: the machine is nearly always up by then, and it never waits past it. */
const HOLD = 3000
const FADE = 500

/**
 * The homepage on a full load: a window in the Classic's own language (striped
 * title bar, close box, hard shadow) holding the dog as a one-bit picture, the
 * name and a progress bar, held over the page for three seconds while the
 * machine loads underneath, then faded off so the whole page arrives at once.
 * Nothing in it reacts to the pointer.
 *
 * It is in the server's HTML, so it covers the page from the first paint.
 * Arriving at the homepage by a link inside the site skips it (the cross-fade
 * does that job). Without JavaScript it never shows.
 */
export default function Loader() {
  const [phase, setPhase] = useState<'up' | 'fading' | 'gone'>(() => (loaded ? 'gone' : 'up'))
  const [timeUp, setTimeUp] = useState(false)
  const gone = phase === 'gone'

  // The page under it stays put while it is up. Not by hiding its overflow:
  // the scrollbar coming back narrows the page, the machine's canvas resizes,
  // and the whole screen flashes. The ways in are blocked instead.
  useEffect(() => {
    if (gone) return
    loaded = true
    holdScroll(true)
    const block = (e: Event) => e.preventDefault()
    const keys = (e: KeyboardEvent) => {
      if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) e.preventDefault()
    }
    window.addEventListener('wheel', block, { passive: false })
    window.addEventListener('touchmove', block, { passive: false })
    window.addEventListener('keydown', keys)
    return () => {
      holdScroll(false)
      window.removeEventListener('wheel', block)
      window.removeEventListener('touchmove', block)
      window.removeEventListener('keydown', keys)
    }
  }, [gone])

  useEffect(() => {
    if (gone) return
    const t = window.setTimeout(() => setTimeUp(true), HOLD)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // the full hold, always; and if the machine is still not up by then, it goes anyway
  useEffect(() => {
    if (phase === 'up' && timeUp) setPhase('fading')
  }, [phase, timeUp])

  useEffect(() => {
    if (phase !== 'fading') return
    const t = window.setTimeout(() => setPhase('gone'), FADE)
    return () => window.clearTimeout(t)
  }, [phase])

  if (gone) return null

  return (
    <div
      id="page-loader"
      aria-hidden
      className="fixed inset-0 z-[100] flex items-center justify-center px-5"
      style={{
        background: BG,
        color: INK,
        opacity: phase === 'fading' ? 0 : 1,
        transition: `opacity ${FADE}ms ease`,
        pointerEvents: phase === 'fading' ? 'none' : 'auto',
      }}
    >
      <style>{`
        /* never strand a page behind it: a script that dies lets go */
        #page-loader { animation: page-loader-bail 0s linear ${HOLD + 2000}ms forwards }
        @keyframes page-loader-bail { to { opacity: 0; visibility: hidden } }
        /* stepped, the way a one-bit progress bar fills */
        #page-loader-bar { width: 100%; animation: page-loader-fill ${HOLD}ms steps(24, end) both }
        @keyframes page-loader-fill { from { width: 0 } to { width: 100% } }
        @media (prefers-reduced-motion: reduce) { #page-loader-bar { animation: none } }
      `}</style>
      <noscript>
        <style>{`#page-loader { display: none }`}</style>
      </noscript>
      <div className="w-full max-w-[480px]" style={{ border: `1px solid ${INK}`, boxShadow: `3px 3px 0 0 ${INK}`, background: BG }}>
        {/* the title bar: six rules, a close box, the title on a gap in the rules */}
        <div className="relative flex h-[22px] items-center px-2" style={{ borderBottom: `1px solid ${INK}` }}>
          <div className="absolute inset-x-2 top-[4px] h-[13px]" style={{ background: `repeating-linear-gradient(${INK} 0 1px, transparent 1px 3px)` }} />
          <span className="relative block h-[11px] w-[11px]" style={{ border: `1px solid ${INK}`, background: BG, boxShadow: `0 0 0 2px ${BG}` }} />
          <span className={`${mono.className} absolute left-1/2 -translate-x-1/2 px-3 text-[14px] leading-none`} style={{ background: BG }}>
            yihan.dev
          </span>
        </div>
        <div className="flex flex-col items-center px-8 pt-9 pb-8">
          <div className="relative" style={{ width: DOG_W, height: DOG_H }}>
            {DOG.map((d) => (
              <div
                key={d.src}
                className="absolute inset-0"
                style={{
                  background: d.ink,
                  maskImage: `url(${d.src})`,
                  WebkitMaskImage: `url(${d.src})`,
                  maskSize: '100% 100%',
                  WebkitMaskSize: '100% 100%',
                  imageRendering: 'pixelated',
                }}
              />
            ))}
          </div>
          <span className={`${serif.className} mt-6 text-[42px] leading-none sm:text-[52px]`}>Yihan Hong</span>
          <span className={`${mono.className} mt-3 text-center text-[13px] sm:text-[15px]`}>engineer, and a few other things.</span>
          <div className="mt-8 w-full">
            <div className="h-[10px] p-px" style={{ border: `1px solid ${INK}` }}>
              <div id="page-loader-bar" className="h-full" style={{ background: INK }} />
            </div>
            <div className={`${mono.className} mt-2.5 flex justify-between text-[13px] leading-none`}>
              <span>loading the desktop</span>
              <span>one moment</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
