'use client'

import { useEffect, useRef } from 'react'

import { COLORS } from '@/styles/tokens'

/** A silent project video: plays once when it comes into view, unless the reader asked for less motion. */
export default function ProjectVideo({ src, label }: { src: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const v = ref.current
    if (!v || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(
      ([en]) => {
        if (!en.isIntersecting) return
        io.disconnect()
        void v.play().catch(() => {})
      },
      { threshold: 0.5 },
    )
    io.observe(v)
    return () => io.disconnect()
  }, [])

  return (
    <figure className="mt-12 border-y py-px md:mt-16" style={{ borderColor: COLORS.hairline }}>
      <video ref={ref} src={`${src}#t=0.1`} aria-label={label} muted playsInline controls preload="metadata" className="block aspect-video w-full bg-black" />
    </figure>
  )
}
