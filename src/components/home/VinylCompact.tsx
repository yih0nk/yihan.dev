'use client'

import { useEffect, useRef, useState } from 'react'
import { useThemeColors } from '@/lib/useThemeColors'
import { RESTING_LABEL } from './tracks'

const TAU = Math.PI * 2

export default function VinylCompact({
  label,
  reduced,
  size = 188,
  art = null,
  progress = 0,
}: {
  /** rgb; the resting grey when nothing is known */
  label?: [number, number, number]
  reduced: boolean
  size?: number
  art?: string | null
  /** 0..1 through the track */
  progress?: number
}) {
  // theme is read through a ref, not the effect deps: a rebuild resets the spin to angle zero
  const theme = useThemeColors()
  const themeRef = useRef(theme)
  const repaintRef = useRef<(() => void) | null>(null)
  useEffect(() => {
    themeRef.current = theme
    repaintRef.current?.()
  }, [theme])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Read inside the loop so a track change never re-initialises the canvas.
  const targetRef = useRef<[number, number, number]>(label ?? RESTING_LABEL)
  const artRef = useRef<HTMLImageElement | null>(null)
  // a ref, like the label colour: a position tick must not rebuild the canvas
  const progressRef = useRef(0)
  /** Bumped when a cover finishes loading, to force a repaint while parked. */
  const [artLoaded, setArtLoaded] = useState(0)

  useEffect(() => {
    targetRef.current = label ?? RESTING_LABEL
  }, [label])

  useEffect(() => {
    progressRef.current = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0
  }, [progress])

  useEffect(() => {
    if (!art) {
      artRef.current = null
      setArtLoaded((n) => n + 1)
      return
    }
    let alive = true
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (!alive) return
      artRef.current = img
      setArtLoaded((n) => n + 1)
    }
    img.onerror = () => {
      if (!alive) return
      artRef.current = null
      setArtLoaded((n) => n + 1)
    }
    img.src = art
    return () => {
      alive = false
      img.onload = null
      img.onerror = null
    }
  }, [art])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let alive = true
    let raf = 0
    let W = 0
    let H = 0

    /** sized by a ResizeObserver, not a rAF retry: rAF never fires in a background tab */
    const build = () => {
      if (!alive) return
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      const nw = Math.round(w * dpr)
      const nh = Math.round(h * dpr)
      // assigning width/height clears the canvas even when unchanged, so skip the no-op
      if (nw === W && nh === H) return
      W = canvas.width = nw
      H = canvas.height = nh
      draw(performance.now())
    }

    const rgb: [number, number, number] = [...(label ?? RESTING_LABEL)]
    const started = performance.now()
    let last = started
    let armEase = progressRef.current

    /** starts false: the observer reports the truth on its first callback, right after observe */
    let onScreen = false
    let running = false

    const tick = () => {
      if (!alive) return
      if (!onScreen || document.hidden) {
        running = false
        return
      }
      raf = requestAnimationFrame(tick)
      draw(performance.now())
    }

    const start = () => {
      if (running || !alive) return
      running = true
      // a gap in the loop is a gap in wall clock: without this the first dt spans the whole gap
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting
        if (onScreen) start()
      },
      { rootMargin: '120px' }
    )

    const onVisibility = () => {
      if (!document.hidden) start()
    }

    const draw = (now: number) => {
      if (!W || !H) return

      const dt = Math.min((now - last) / 1000, 0.25)
      last = now

      const tgt = targetRef.current
      const k = 1 - Math.exp(-dt * 3.4)
      rgb[0] += (tgt[0] - rgb[0]) * k
      rgb[1] += (tgt[1] - rgb[1]) * k
      rgb[2] += (tgt[2] - rgb[2]) * k

      // 33 1/3 rpm = 0.5556 rev/s, taken from wall clock
      const spin = reduced ? -0.35 : ((now - started) / 1000) * 0.5556 * TAU

      armEase += (progressRef.current - armEase) * (1 - Math.exp(-dt * 2.6))

      ctx.clearRect(0, 0, W, H)

      const S = Math.min(W, H)
      const cx = W * 0.5
      const cy = H * 0.5
      const R = S * 0.42
      // 0.44 is the ceiling: the groove field starts at 0.46R
      const LR = R * 0.44

      // contact shadow
      ctx.save()
      ctx.translate(cx + S * 0.008, cy + S * 0.018)
      const shade = ctx.createRadialGradient(0, 0, R * 0.55, 0, 0, R * 1.14)
      shade.addColorStop(0, 'rgba(16,18,22,0.18)')
      shade.addColorStop(0.76, 'rgba(16,18,22,0.07)')
      shade.addColorStop(1, 'rgba(16,18,22,0)')
      ctx.beginPath()
      ctx.arc(0, 0, R * 1.14, 0, TAU)
      ctx.fillStyle = shade
      ctx.fill()
      ctx.restore()

      ctx.save()
      ctx.translate(cx, cy)

      // disc body
      const body = ctx.createRadialGradient(-R * 0.3, -R * 0.34, R * 0.04, 0, 0, R)
      body.addColorStop(0, '#26282e')
      body.addColorStop(0.55, '#16181c')
      body.addColorStop(1, '#0c0d10')
      ctx.beginPath()
      ctx.arc(0, 0, R, 0, TAU)
      ctx.fillStyle = body
      ctx.fill()

      // grooves
      ctx.save()
      ctx.rotate(spin)
      const step = Math.max(2.6 * dpr, R * 0.052)
      let band = 0
      for (let r = R * 0.46; r < R * 0.97; r += step) {
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, TAU)
        ctx.strokeStyle =
          band % 4 === 0 ? 'rgba(255,255,255,0.085)' : 'rgba(255,255,255,0.038)'
        ctx.lineWidth = dpr
        ctx.stroke()
        band += 1
      }
      // the sheen, inside the rotation so it turns with the grooves
      const streak = ctx.createLinearGradient(-R, -R * 0.55, R, R * 0.55)
      streak.addColorStop(0, 'rgba(255,255,255,0)')
      streak.addColorStop(0.44, 'rgba(255,255,255,0.04)')
      streak.addColorStop(0.5, 'rgba(255,255,255,0.115)')
      streak.addColorStop(0.56, 'rgba(255,255,255,0.04)')
      streak.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.beginPath()
      ctx.arc(0, 0, R * 0.99, 0, TAU)
      ctx.fillStyle = streak
      ctx.fill()
      ctx.restore()

      // rim
      ctx.beginPath()
      ctx.arc(0, 0, R - dpr * 0.5, 0, TAU)
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'
      ctx.lineWidth = dpr
      ctx.stroke()

      // label: the base colour, and the whole label when there is no art
      const cr = Math.round(rgb[0])
      const cg = Math.round(rgb[1])
      const cb = Math.round(rgb[2])
      ctx.beginPath()
      ctx.arc(0, 0, LR, 0, TAU)
      ctx.fillStyle = `rgb(${cr},${cg},${cb})`
      ctx.fill()

      /** crossOrigin is left unset: the canvas is tainted, so never read pixels back here */
      const cover = artRef.current
      if (cover) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(0, 0, LR, 0, TAU)
        ctx.clip()
        ctx.rotate(spin)
        // cover-fit, cropped from the centre
        const iw = cover.naturalWidth
        const ih = cover.naturalHeight
        if (iw && ih) {
          const side = LR * 2
          const sc = Math.max(side / iw, side / ih)
          const dw = iw * sc
          const dh = ih * sc
          ctx.drawImage(cover, -dw / 2, -dh / 2, dw, dh)
        }
        ctx.restore()
      }

      // the paper sheen halves over a cover, where it reads as a white wash
      const paperLit = cover ? 0.08 : 0.16
      const paperEdge = cover ? 0.07 : 0.13
      const paper = ctx.createRadialGradient(-LR * 0.3, -LR * 0.34, LR * 0.05, 0, 0, LR)
      paper.addColorStop(0, `rgba(255,255,255,${paperLit})`)
      paper.addColorStop(0.7, 'rgba(255,255,255,0)')
      paper.addColorStop(1, `rgba(0,0,0,${paperEdge})`)
      ctx.beginPath()
      ctx.arc(0, 0, LR, 0, TAU)
      ctx.fillStyle = paper
      ctx.fill()
      ctx.beginPath()
      ctx.arc(0, 0, LR, 0, TAU)
      ctx.strokeStyle = 'rgba(0,0,0,0.22)'
      ctx.lineWidth = dpr
      ctx.stroke()

      // spindle
      ctx.beginPath()
      ctx.arc(0, 0, R * 0.035, 0, TAU)
      ctx.fillStyle = themeRef.current.bg
      ctx.fill()
      ctx.strokeStyle = 'rgba(0,0,0,0.26)'
      ctx.lineWidth = dpr
      ctx.stroke()

      ctx.restore()

      /** the arm is solved by the law of cosines from a fixed pivot, so its length never changes */
      const stylusR = R * (0.92 - 0.46 * armEase)
      const pvx = cx + R * 1.02
      const pvy = cy - R * 0.94
      const armLen = R * 1.30
      const pc = Math.hypot(cx - pvx, cy - pvy)
      const basePhi = Math.atan2(cy - pvy, cx - pvx)
      const cosD = Math.max(
        -1,
        Math.min(1, (armLen * armLen + pc * pc - stylusR * stylusR) / (2 * armLen * pc))
      )
      const phi = basePhi - Math.acos(cosD)
      const tipx = pvx + Math.cos(phi) * armLen
      const tipy = pvy + Math.sin(phi) * armLen
      ctx.lineCap = 'round'
      ctx.strokeStyle = 'rgba(12,14,18,0.13)'
      ctx.lineWidth = 3.2 * dpr
      ctx.beginPath()
      ctx.moveTo(pvx + 1.5 * dpr, pvy + 3.5 * dpr)
      ctx.lineTo(tipx + 1.5 * dpr, tipy + 3.5 * dpr)
      ctx.stroke()
      ctx.strokeStyle = '#b4b8bf'
      ctx.lineWidth = 2.6 * dpr
      ctx.beginPath()
      ctx.moveTo(pvx, pvy)
      ctx.lineTo(tipx, tipy)
      ctx.stroke()
      // pivot
      ctx.beginPath()
      ctx.arc(pvx, pvy, 5.2 * dpr, 0, TAU)
      ctx.fillStyle = '#c6c9cf'
      ctx.fill()
      ctx.strokeStyle = 'rgba(20,22,26,0.3)'
      ctx.lineWidth = dpr
      ctx.stroke()
      // headshell
      ctx.beginPath()
      ctx.arc(tipx, tipy, 2.6 * dpr, 0, TAU)
      ctx.fillStyle = '#20232a'
      ctx.fill()
    }

    // wiring stays below draw: build and tick close over it and would hit its dead zone earlier
    repaintRef.current = () => draw(performance.now())

    const sizer = new ResizeObserver(build)
    sizer.observe(canvas)
    build()
    observer.observe(canvas)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      repaintRef.current = null
      alive = false
      running = false
      sizer.disconnect()
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      cancelAnimationFrame(raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, artLoaded])

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <canvas ref={canvasRef} aria-hidden className="block h-full w-full" />
    </div>
  )
}
