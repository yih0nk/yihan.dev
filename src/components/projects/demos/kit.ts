// Shared pieces for the project demos: each demo is plain DOM and canvas code mounted on one element.

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (x: number) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}

/** A repeatable random stream, so a demo looks the same on every visit. */
export function rng(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The family behind one of the site's faces, for canvas text. */
export function face(name: 'display' | 'body' | 'mono') {
  const fallback = { display: 'Georgia, serif', body: 'system-ui, sans-serif', mono: 'ui-monospace, Menlo, monospace' }[name]
  const own = getComputedStyle(document.documentElement).getPropertyValue(`--font-${name}-face`).trim()
  return own ? `${own}, ${fallback}` : fallback
}

type Listener<E> = (event: E) => void

/** Everything a demo starts goes through one of these, so leaving the page undoes all of it. */
export interface Scope {
  alive: boolean
  on<K extends keyof HTMLElementEventMap>(target: HTMLElement, type: K, fn: Listener<HTMLElementEventMap[K]>, options?: AddEventListenerOptions): void
  on<K extends keyof WindowEventMap>(target: Window, type: K, fn: Listener<WindowEventMap[K]>, options?: AddEventListenerOptions): void
  on<K extends keyof DocumentEventMap>(target: Document, type: K, fn: Listener<DocumentEventMap[K]>, options?: AddEventListenerOptions): void
  on(target: EventTarget, type: string, fn: Listener<Event>, options?: AddEventListenerOptions): void
  after(ms: number, fn: () => void): void
  every(ms: number, fn: () => void): () => void
  onEnd(fn: () => void): void
  end(): void
}

export function scope(): Scope {
  const undo: (() => void)[] = []
  const self: Scope = {
    alive: true,
    on(target: EventTarget, type: string, fn: Listener<never>, options?: AddEventListenerOptions) {
      target.addEventListener(type, fn as EventListener, options)
      undo.push(() => target.removeEventListener(type, fn as EventListener, options))
    },
    after(ms, fn) {
      const id = window.setTimeout(() => self.alive && fn(), ms)
      undo.push(() => window.clearTimeout(id))
    },
    every(ms, fn) {
      const id = window.setInterval(() => self.alive && fn(), ms)
      const stop = () => window.clearInterval(id)
      undo.push(stop)
      return stop
    },
    onEnd(fn) {
      undo.push(fn)
    },
    end() {
      if (!self.alive) return
      self.alive = false
      for (const fn of undo.splice(0).reverse()) fn()
    },
  }
  return self
}

/** Looks an element up inside the demo and fails loudly if the markup and the code have drifted apart. */
export function pick<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
  const el = root.querySelector<T>(selector)
  if (!el) throw new Error(`demo markup is missing ${selector}`)
  return el
}

/** Runs fn(dt) every frame while el is on screen; fn returns false to sleep until wake() is called. */
export function loop(s: Scope, el: Element, fn: (dt: number, now: number) => boolean | void) {
  let visible = false
  let raf = 0
  let last = 0
  const tick = (now: number) => {
    raf = 0
    if (!s.alive || !visible || document.hidden) return
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (fn(dt, now) !== false && !raf) raf = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (!s.alive || !visible || raf || document.hidden) return
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    wake()
  })
  seen.observe(el)
  s.on(document, 'visibilitychange', wake)
  s.onEnd(() => {
    seen.disconnect()
    cancelAnimationFrame(raf)
  })
  return wake
}

/** Keeps a 2D canvas sharp at the size it is shown; cb runs whenever that size changes. */
export function fit(s: Scope, canvas: HTMLCanvasElement, cb: (width: number, height: number, ratio: number) => void) {
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no 2d canvas here')
  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !s.alive) return
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    cb(w, h, ratio)
  }
  const watch = new ResizeObserver(resize)
  watch.observe(canvas)
  s.onEnd(() => watch.disconnect())
  return ctx
}

/** Paints the filled part of a range input and reports its value; returns a setter for moving it from code. */
export function slider(s: Scope, el: HTMLInputElement, fn: (value: number) => void) {
  const paint = () => el.style.setProperty('--p', `${((+el.value - +el.min) / (+el.max - +el.min)) * 100}%`)
  s.on(el, 'input', () => {
    paint()
    fn(+el.value)
  })
  paint()
  return (value: number) => {
    el.value = String(value)
    paint()
  }
}
