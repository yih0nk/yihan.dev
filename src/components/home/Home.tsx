'use client'

import dynamic from 'next/dynamic'
import { Component, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

import { lastScrollAt, pageScrolling } from '@/lib/pageScroll'
import type { InitialNowPlaying } from '@/lib/spotify'
import { COLORS, FONTS } from '@/styles/tokens'
import AboutComposed from './AboutComposed'
import HomeWork from './HomeWork'
import Loader from './Loader'
import { NameLayer } from './mac/NameLayer'
import { TAGLINE, canRunWebGL2 } from './mac/shared'
import { REEL_SETTLED } from './reelEvent'

/** The machine (three.js and all) comes in its own chunk, after the page. */
const MacHero = dynamic(() => import('./mac/MacHero'), { ssr: false })

/** catches the machine's effect throwing (a GPU that cannot compile a shader): the page goes on */
class HeroGuard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** one screen tall, but not resized when a shrinking browser toolbar changes the screen's height */
function useSteadyHeight(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const probe = document.createElement('div')
    probe.style.cssText = 'position:fixed;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none'
    document.body.appendChild(probe)
    pageScrolling() // starts listening for scrolls
    let width = 0
    let height = 0
    const fit = () => {
      const h = probe.clientHeight
      const resting = window.scrollY < 4 && performance.now() - lastScrollAt() > 500
      if (window.innerWidth === width && Math.abs(h - height) < 120 && !resting) return
      width = window.innerWidth
      height = h
      el.style.height = `${h}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => {
      window.removeEventListener('resize', fit)
      probe.remove()
      el.style.height = ''
    }
  }, [ref])
}

function Hero() {
  const ref = useRef<HTMLElement>(null)
  useSteadyHeight(ref)
  const [gl, setGl] = useState(true)
  const [leaned, setLeaned] = useState(false)
  const [macLife, setMacLife] = useState(0) // counted up to mount the machine again after a GPU reset
  useEffect(() => setGl(canRunWebGL2()), [])
  useEffect(() => {
    // no machine to boot: the hero has landed as far as it is going to
    if (!gl) window.dispatchEvent(new CustomEvent(REEL_SETTLED))
  }, [gl])
  return (
    <section ref={ref} className="relative h-[100svh] w-full overflow-hidden select-none" style={{ background: COLORS.bg }}>
      <h1 className="sr-only">Yihan Hong. {TAGLINE}</h1>
      <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: leaned ? 0 : 1 }}>
        <NameLayer mode={gl ? 'paint' : 'type'} />
      </div>
      {gl && (
        <HeroGuard onFail={() => setGl(false)}>
          <MacHero key={macLife} onLean={setLeaned} onReset={() => setMacLife((n) => n + 1)} />
        </HeroGuard>
      )}
    </section>
  )
}

const { bg: BG, ink: INK } = COLORS
const FALLBACK_FACE = FONTS.display

export default function Home({
  font,
  nowPlaying = null,
}: {
  font: string
  /** Resolved by the server so the record is never blank on first paint. */
  nowPlaying?: InitialNowPlaying | null
}) {
  // an empty string invalidates the ctx.font shorthand: the canvas would draw in 10px system sans
  const face = font.trim() ? font : FALLBACK_FACE

  return (
    <div className="w-full overflow-x-clip" style={{ backgroundColor: BG, color: INK }}>
      <Loader />
      <Hero />
      <AboutComposed font={face} nowPlaying={nowPlaying} />
      <HomeWork />

      <div aria-hidden className="h-4 md:h-6" />
    </div>
  )
}
