import { clamp, fit, loop, pick, scope, type Scope } from '@/components/projects/demos/kit'

/** Wires up the play page: the recordings, the rally and the picture viewer. */
export function mount(root: HTMLElement): () => void {
  const s = scope()
  tunes(s, root)
  rally(s, root)
  viewer(s, root)
  return () => s.end()
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

/** The recordings share one audio element; pressing a waveform jumps to that point. */
function tunes(s: Scope, root: HTMLElement) {
  const audio = new Audio()
  audio.preload = 'none'
  const rows = [...root.querySelectorAll<HTMLElement>('.tune')]
  let current: HTMLElement | undefined

  const wave = (row: HTMLElement) => pick(row, '.wv')
  const length = (row: HTMLElement) => Number(wave(row).getAttribute('aria-valuemax'))
  const paint = (row: HTMLElement) => {
    const mine = row === current
    const played = mine && audio.duration ? audio.currentTime / audio.duration : 0
    const bars = [...wave(row).children]
    bars.forEach((bar, i) => bar.classList.toggle('p', played > 0 && i / bars.length < played))
    wave(row).setAttribute('aria-valuenow', String(Math.round(played * length(row))))
    pick(row, 'time').textContent = clock(mine && audio.readyState ? audio.currentTime : length(row))
    const playing = mine && !audio.paused
    row.classList.toggle('on', playing)
    pick(row, '.pl').setAttribute('aria-label', `${playing ? 'pause' : 'play'} ${pick(row, 'b').textContent}`)
  }
  const play = (row: HTMLElement, from?: number) => {
    const before = current
    if (current !== row) {
      current = row
      audio.src = row.dataset.src ?? ''
    }
    if (before && before !== row) paint(before)
    if (from !== undefined) {
      const jump = () => (audio.currentTime = from * audio.duration)
      if (audio.readyState) jump()
      else audio.addEventListener('loadedmetadata', jump, { once: true })
    }
    audio.play().catch(() => {})
  }
  const toggle = (row: HTMLElement) => (current === row && !audio.paused ? audio.pause() : play(row))

  for (const row of rows) {
    const bars = wave(row)
    s.on(pick(row, '.pl'), 'click', () => toggle(row))
    s.on(bars, 'click', (e) => {
      const box = bars.getBoundingClientRect()
      play(row, clamp((e.clientX - box.left) / box.width, 0, 0.99))
    })
    s.on(bars, 'keydown', (e) => {
      const skip = e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0
      if (skip && current === row && audio.duration) {
        e.preventDefault()
        audio.currentTime = clamp(audio.currentTime + skip, 0, audio.duration - 0.1)
      }
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        toggle(row)
      }
    })
  }
  for (const type of ['timeupdate', 'play', 'pause', 'ended', 'seeked']) s.on(audio, type, () => current && paint(current))
  s.onEnd(() => {
    audio.pause()
    audio.removeAttribute('src')
    current = undefined
    rows.forEach(paint)
  })
}

/** A sketch or photo opens larger, from the same sizes the page already offers for it. */
function viewer(s: Scope, root: HTMLElement) {
  const dialog = pick<HTMLDialogElement>(root, 'dialog')
  const big = pick<HTMLImageElement>(dialog, 'img')
  const empty = () => {
    big.removeAttribute('srcset')
    big.removeAttribute('src')
  }
  for (const button of root.querySelectorAll<HTMLButtonElement>('.ph')) {
    s.on(button, 'click', () => {
      const small = pick<HTMLImageElement>(button, 'img')
      big.alt = small.alt
      big.sizes = '94vw'
      big.srcset = small.srcset
      big.src = small.src
      dialog.showModal()
    })
  }
  s.on(dialog, 'click', () => dialog.close())
  s.on(dialog, 'close', empty)
  s.onEnd(() => {
    if (dialog.open) dialog.close()
    empty()
  })
}

// the court is 96 units tall however big it is drawn; speeds are in those units a second
const TALL = 96
const GRAVITY = 150
const DRAG = 0.011
const HIT = 178
const CORK = 3.4
const FLOOR = TALL * 0.9
const BEST = 'play:rally:best'
const TURN = Math.PI * 2
const ARROWS: Record<string, 'left' | 'right' | 'up' | 'down'> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
}

type Point = [number, number]

/** The court from behind the short service line: metres in, pixels out. */
function court(x: CanvasRenderingContext2D, w: number, h: number) {
  const camera = 2.6
  const net = 6
  const at = (across: number, away: number, up = 0): Point => [w / 2 + (h * across) / away, h * 0.3 + (h * (camera - up)) / away]
  const path = (points: Point[]) => {
    x.beginPath()
    points.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)))
  }
  const line = (...points: Point[]) => {
    path(points)
    x.stroke()
  }
  x.fillStyle = '#101a16'
  x.fillRect(0, 0, w, h)
  const wall = at(0, 17)[1]
  x.fillStyle = '#12201a'
  x.fillRect(0, wall, w, h - wall)
  x.fillStyle = '#172a21'
  path([at(-3.05, 12.7), at(3.05, 12.7), at(3.05, 2.9), at(-3.05, 2.9)])
  x.fill()

  x.strokeStyle = 'rgba(255,255,255,.3)'
  x.lineWidth = 1.5
  line(at(-3.05, 12.7), at(3.05, 12.7))
  line(at(-3.05, 11.94), at(3.05, 11.94))
  line(at(-3.05, 7.98), at(3.05, 7.98))
  line(at(0, 7.98), at(0, 12.7))
  for (const across of [-3.05, -2.59, 2.59, 3.05]) line(at(across, 12.7), at(across, 2.9))
  x.lineWidth = 2
  line(at(-3.05, 4.02), at(3.05, 4.02))
  line(at(0, 4.02), at(0, 2.9))

  x.strokeStyle = 'rgba(255,255,255,.09)'
  x.lineWidth = 1
  for (let i = -40; i <= 40; i++) line(at(i * 0.07625, net, 0.77), at(i * 0.07625, net, 1.53))
  for (let i = 0; i <= 10; i++) line(at(-3.05, net, 0.77 + i * 0.076), at(3.05, net, 0.77 + i * 0.076))
  x.strokeStyle = '#dfe2e6'
  x.lineWidth = 3
  line(at(-3.05, net, 1.55), at(0, net, 1.524), at(3.05, net, 1.55))
  x.strokeStyle = '#aeb3ba'
  line(at(-3.09, net, 0), at(-3.09, net, 1.57))
  line(at(3.09, net, 0), at(3.09, net, 1.57))
}

/** Keep the shuttle up: the mouse or the arrow keys move the racket, a tap swings it on a phone. */
function rally(s: Scope, root: HTMLElement) {
  const canvas = pick<HTMLCanvasElement>(root, '#cs')
  const count = pick(root, '#n')
  const status = pick(root, '#st')
  const opening = status.textContent
  const shuttle = { x: 0, y: 0, vx: 0, vy: 0, a: Math.PI }
  const racket = { x: 0, y: 0, vx: 0, a: -0.35, swing: 0, on: false, seen: false }
  const goal = { x: 0, y: 0 }
  const held = { left: 0, right: 0, up: 0, down: 0 }
  let mode: 'wait' | 'live' | 'down' = 'wait'
  let wide = 160
  let unit = 7
  let w = 0
  let h = 0
  let hits = 0
  let best = 0
  let cool = 0
  let owed = 0
  let quiet = 0
  let back: HTMLCanvasElement | undefined
  try {
    best = Number(window.localStorage.getItem(BEST)) || 0
  } catch {}

  const tail = () => (best ? `, best ${best}` : '')
  const say = (text: string) => {
    count.textContent = mode === 'live' ? String(hits) : ''
    status.textContent = text
  }

  const drawRacket = () => {
    const tall = 8.4 * unit
    const across = 6.6 * unit
    x.save()
    x.translate(racket.x * unit, racket.y * unit)
    x.rotate(racket.a - Math.sin(racket.swing * Math.PI) * 0.5)
    x.strokeStyle = 'rgba(255,255,255,.4)'
    x.lineWidth = 1
    x.save()
    x.beginPath()
    x.ellipse(0, 0, across, tall, 0, 0, TURN)
    x.fillStyle = 'rgba(255,255,255,.06)'
    x.fill()
    x.clip()
    x.beginPath()
    for (let i = -8; i <= 8; i++) {
      x.moveTo((i * across) / 8, -tall)
      x.lineTo((i * across) / 8, tall)
      x.moveTo(-across, (i * tall) / 8)
      x.lineTo(across, (i * tall) / 8)
    }
    x.stroke()
    x.restore()
    x.lineCap = 'round'
    x.strokeStyle = '#f2f4f1'
    x.lineWidth = Math.max(3, unit * 0.62)
    x.beginPath()
    x.ellipse(0, 0, across, tall, 0, 0, TURN)
    x.stroke()
    x.beginPath()
    x.moveTo(0, tall)
    x.lineTo(0, tall + 9 * unit)
    x.lineWidth = Math.max(3, unit * 0.5)
    x.stroke()
    x.strokeStyle = '#e4572e'
    x.lineWidth = Math.max(6, unit * 1.35)
    x.beginPath()
    x.moveTo(0, tall + 9.6 * unit)
    x.lineTo(0, tall + 17 * unit)
    x.stroke()
    x.restore()
  }
  const drawShuttle = () => {
    const q = CORK * unit
    x.fillStyle = `rgba(0,0,0,${0.28 * clamp(shuttle.y / TALL)})`
    x.beginPath()
    x.ellipse(shuttle.x * unit, (FLOOR + 3) * unit, q * (1.5 - 0.7 * (1 - shuttle.y / TALL)), q * 0.3, 0, 0, TURN)
    x.fill()
    x.save()
    x.translate(shuttle.x * unit, shuttle.y * unit)
    x.rotate(shuttle.a)
    for (let i = -3; i <= 3; i++) {
      const u = i / 3
      x.fillStyle = i % 2 ? '#dfe5df' : '#f7f9f5'
      x.beginPath()
      x.moveTo(u * q * 0.42 - q * 0.1, -q * 0.1)
      x.lineTo(u * q * 0.42 + q * 0.1, -q * 0.1)
      x.lineTo(u * q * 1.12 + q * 0.24, q * 2.2)
      x.lineTo(u * q * 1.12, q * (2.42 - 0.12 * Math.abs(i)))
      x.lineTo(u * q * 1.12 - q * 0.24, q * 2.2)
      x.fill()
    }
    x.strokeStyle = 'rgba(40,60,50,.35)'
    x.lineWidth = 1
    for (const [down, half] of [
      [0.7, 0.62],
      [1.25, 0.82],
    ]) {
      x.beginPath()
      x.moveTo(-q * half, q * down)
      x.lineTo(q * half, q * down)
      x.stroke()
    }
    x.fillStyle = '#fbfaf5'
    x.beginPath()
    x.arc(0, -q * 0.1, q * 0.58, 0, TURN)
    x.fill()
    x.fillStyle = '#e4572e'
    x.fillRect(-q * 0.56, q * 0.02, q * 1.12, q * 0.16)
    x.restore()
  }
  const draw = () => {
    if (!w || !back) return
    x.drawImage(back, 0, 0, w, h)
    drawShuttle()
    if (racket.on || !racket.seen) drawRacket()
  }
  // the court never changes, so it is drawn once per size and copied in each frame
  const bake = () => {
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const sheet = document.createElement('canvas')
    sheet.width = w * ratio
    sheet.height = h * ratio
    const ctx = sheet.getContext('2d')
    if (!ctx) return
    ctx.scale(ratio, ratio)
    court(ctx, w, h)
    back = sheet
  }
  const place = () => {
    shuttle.x = wide * 0.5
    shuttle.y = TALL * 0.3
    shuttle.vx = shuttle.vy = 0
    shuttle.a = Math.PI
    racket.x = goal.x = wide * 0.5
    racket.y = goal.y = TALL * 0.6
  }

  const hit = () => {
    if (mode !== 'live') {
      hits = 0
      mode = 'live'
    }
    hits++
    const hard = 1 + Math.min(hits, 25) * 0.025
    shuttle.vy = -HIT * (1 + (Math.random() - 0.5) * 0.3)
    const push = (shuttle.x - racket.x) * 4 + racket.vx * 0.25 + (Math.random() - 0.5) * 150 * hard + (wide / 2 - shuttle.x) * 0.35
    shuttle.vx = clamp(shuttle.vx + push, -120, 120)
    cool = 0.22
    racket.swing = 1
    say(`in a row${tail()}`)
  }
  const step = (d: number) => {
    const speed = Math.hypot(shuttle.vx, shuttle.vy)
    if (mode === 'live') {
      shuttle.vx -= DRAG * shuttle.vx * speed * d
      shuttle.vy += (GRAVITY - DRAG * shuttle.vy * speed) * d
      shuttle.x += shuttle.vx * d
      shuttle.y += shuttle.vy * d
      if (shuttle.x < CORK) {
        shuttle.x = CORK
        shuttle.vx = Math.abs(shuttle.vx) * 0.6
      }
      if (shuttle.x > wide - CORK) {
        shuttle.x = wide - CORK
        shuttle.vx = -Math.abs(shuttle.vx) * 0.6
      }
      if (speed > 6) {
        const facing = Math.atan2(shuttle.vy, shuttle.vx) + Math.PI / 2
        shuttle.a += Math.atan2(Math.sin(facing - shuttle.a), Math.cos(facing - shuttle.a)) * Math.min(1, d * 14)
      }
    }
    cool -= d
    if (racket.on && cool <= 0 && (mode !== 'live' || shuttle.vy > -20)) {
      const dx = (shuttle.x - racket.x) / 7.6
      const dy = (shuttle.y - racket.y) / 9.2
      if (dx * dx + dy * dy < 1) hit()
    }
    if (mode === 'live' && shuttle.y > FLOOR) {
      mode = 'down'
      shuttle.y = FLOOR
      shuttle.a = (Math.PI / 2) * (shuttle.vx < 0 ? -1 : 1) + Math.PI
      shuttle.vx = shuttle.vy = 0
      best = Math.max(best, hits)
      try {
        window.localStorage.setItem(BEST, String(best))
      } catch {}
      say(`dropped it after ${hits}${tail()}. scoop it up`)
    }
  }

  const wake = loop(s, canvas, (dt) => {
    if (!w) return false
    if (held.left || held.right || held.up || held.down) {
      goal.x = clamp(goal.x + (held.right - held.left) * 130 * dt, 0, wide)
      goal.y = clamp(goal.y + (held.down - held.up) * 90 * dt, 0, TALL)
      quiet = 0
    }
    const before = racket.x
    const ease = 1 - Math.exp(-dt * 38)
    racket.x += (goal.x - racket.x) * ease
    racket.y += (goal.y - racket.y) * ease
    racket.vx = (racket.x - before) / Math.max(dt, 0.004)
    racket.a += (clamp(racket.vx * 0.004, -0.7, 0.7) - 0.35 - racket.a) * Math.min(1, dt * 12)
    racket.swing = Math.max(0, racket.swing - dt * 5)
    owed = Math.min(owed + dt, 0.1)
    while (owed >= 1 / 120) {
      step(1 / 120)
      owed -= 1 / 120
    }
    draw()
    quiet += dt
    return mode === 'live' || quiet < 1
  })
  const x = fit(s, canvas, (width, height) => {
    const was = wide
    w = width
    h = height
    unit = h / TALL
    wide = w / unit
    bake()
    if (mode === 'wait' && !racket.seen) place()
    else for (const thing of [shuttle, racket, goal]) thing.x *= wide / was
    draw()
  })

  const follow = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    goal.x = (e.clientX - box.left) / unit
    goal.y = (e.clientY - box.top) / unit
    racket.on = racket.seen = true
    quiet = 0
    wake()
  }
  const snap = () => {
    racket.x = goal.x
    racket.y = goal.y
  }
  s.on(canvas, 'pointermove', (e) => {
    if (e.pointerType !== 'touch') follow(e)
  })
  s.on(canvas, 'pointerenter', (e) => {
    if (e.pointerType === 'touch') return
    follow(e)
    if (mode !== 'live') snap()
  })
  s.on(canvas, 'pointerleave', (e) => {
    if (e.pointerType === 'touch') return
    racket.on = false
    quiet = 0
    wake()
  })
  // on a phone a tap near the shuttle is a swing; swipes still scroll the page
  s.on(canvas, 'pointerdown', (e) => {
    if (e.pointerType !== 'touch') return
    follow(e)
    snap()
    racket.on = false
    racket.swing = 1
    if (Math.hypot(shuttle.x - racket.x, shuttle.y - racket.y) < 17) hit()
  })
  s.on(canvas, 'keydown', (e) => {
    const arrow = ARROWS[e.key]
    if (!arrow) return
    e.preventDefault()
    held[arrow] = 1
    racket.on = racket.seen = true
    quiet = 0
    wake()
  })
  s.on(canvas, 'keyup', (e) => {
    const arrow = ARROWS[e.key]
    if (arrow) held[arrow] = 0
  })
  s.on(canvas, 'blur', () => {
    held.left = held.right = held.up = held.down = 0
  })

  if (window.matchMedia('(pointer: coarse)').matches) status.textContent = 'tap the shuttle'
  if (best) status.textContent += tail()
  s.onEnd(() => {
    count.textContent = ''
    status.textContent = opening
  })
}
