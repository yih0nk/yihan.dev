'use client'

import { useEffect, useRef, type ReactNode } from 'react'

export interface Entry {
  id: string
  label: ReactNode
}

/** Lights the entry whose heading has passed the reading line; late headings share what scroll is left. */
function follow(nav: HTMLElement) {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a')]
  const sections = links.flatMap((a) => document.getElementById(a.hash.slice(1)) ?? [])
  if (sections.length !== links.length) return () => {}
  let starts: number[] = []
  const lands: number[] = []
  let hold = -1
  let pin = -1
  let current = -2
  let frame = 0
  let timer = 0

  const light = (k: number) => {
    if (k === current) return
    current = k
    links.forEach((a, i) => (i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')))
  }
  const measure = () => {
    const h = window.innerHeight
    const max = Math.max(0, document.documentElement.scrollHeight - h)
    const line = Math.max(108, Math.min(h * 0.3, 260))
    const tail = Math.min(max, h)
    const squeeze = tail ? (h - line) / tail : 0
    starts = sections.map((s) => {
      const y = (s.querySelector('h2') ?? s).getBoundingClientRect().top + window.scrollY - line
      return y <= max - tail ? y : (y + squeeze * (max - tail)) / (1 + squeeze)
    })
    sections.forEach((s, i) => {
      s.style.scrollMarginTop = ''
      const y = s.getBoundingClientRect().top + window.scrollY
      const own = parseFloat(getComputedStyle(s).scrollMarginTop) || 0
      lands[i] = Math.max(0, Math.min(y - own, i + 1 < starts.length ? starts[i + 1] - 2 : max, max))
      s.style.scrollMarginTop = `${y - lands[i]}px`
    })
  }
  const update = () => {
    frame = 0
    if (hold >= 0) return
    let k = -1
    for (let i = 0; i < starts.length; i++) if (window.scrollY >= starts[i] - 0.5) k = i
    light(k)
  }
  const settle = () => {
    if (pin >= 0 && Math.abs(window.scrollY - lands[pin]) >= 2) sections[pin].scrollIntoView({ behavior: 'instant', block: 'start' })
  }
  const release = () => {
    window.clearTimeout(timer)
    hold = -1
    settle()
    update()
  }
  const layout = () => {
    measure()
    if (hold < 0) settle()
    update()
  }

  // the jump the browser is about to make glides; nothing else on the site should, so it is switched off again at once
  const glide = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const page = document.documentElement
    page.style.scrollBehavior = 'smooth'
    window.setTimeout(() => (page.style.scrollBehavior = ''))
  }
  const onClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const i = links.indexOf(e.currentTarget as HTMLAnchorElement)
    glide()
    measure()
    hold = pin = i
    light(i)
    window.clearTimeout(timer)
    timer = window.setTimeout(release, 1500)
    window.setTimeout(() => {
      if (hold === i && Math.abs(window.scrollY - lands[i]) < 2) release()
    })
  }
  const onScroll = () => {
    if (hold >= 0) {
      if (Math.abs(window.scrollY - lands[hold]) < 2) release()
    } else if (!frame) frame = requestAnimationFrame(update)
  }
  const onScrollEnd = () => {
    if (hold >= 0) release()
  }
  const onTouch = () => {
    pin = -1
    if (hold >= 0) release()
  }

  const passive = { passive: true }
  const touches = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const
  links.forEach((a) => a.addEventListener('click', onClick))
  window.addEventListener('scroll', onScroll, passive)
  window.addEventListener('scrollend', onScrollEnd)
  touches.forEach((type) => window.addEventListener(type, onTouch, passive))
  window.addEventListener('resize', layout)
  window.addEventListener('load', layout)
  const watch = new ResizeObserver(layout)
  watch.observe(document.documentElement)
  pin = links.findIndex((a) => a.hash === window.location.hash)
  layout()

  return () => {
    links.forEach((a) => {
      a.removeEventListener('click', onClick)
      a.removeAttribute('aria-current')
    })
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('scrollend', onScrollEnd)
    touches.forEach((type) => window.removeEventListener(type, onTouch))
    window.removeEventListener('resize', layout)
    window.removeEventListener('load', layout)
    watch.disconnect()
    window.clearTimeout(timer)
    cancelAnimationFrame(frame)
    sections.forEach((s) => (s.style.scrollMarginTop = ''))
  }
}

/** The contents list beside a long page; it stays put while the page scrolls. */
export default function Contents({ entries }: { entries: Entry[] }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => (ref.current ? follow(ref.current) : undefined), [entries])
  return (
    <nav ref={ref} className="toc" aria-label="contents">
      <span className="lab">contents</span>
      {entries.map((entry) => (
        <a key={entry.id} href={`#${entry.id}`}>
          {entry.label}
        </a>
      ))}
    </nav>
  )
}
