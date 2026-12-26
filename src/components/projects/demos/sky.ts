import { clamp, face, fit, lerp, loop, pick, reducedMotion, rng, scope, smooth } from './kit'

type Vec = [number, number, number]

interface Spot {
  x: number
  y: number
}

interface Orbit {
  radius: number
  /** radians per day */
  rate: number
  /** the angle it sits at on day MID */
  phase: number
  tilt: number
  node: number
}

interface Planet extends Orbit {
  size: number
  tint: string
  no: number
  picked: boolean
  /** 0 to 1 while its ring closes in */
  found: number
}

interface Star {
  dir: Vec
  size: number
  alpha: number
  tint: string
  twinkle: number
}

/** Something on screen that a tap can land on. */
interface Light extends Spot {
  planet: Planet | null
}

interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

interface Camera {
  /** 0 standing on your own world, 1 pulled back to see the whole system */
  out: number
  dir(d: Vec): Spot | null
  point(p: Vec): Spot | null
}

const DEG = Math.PI / 180
const TURN = 6.2832
const SPAN = 200
const MID = 100
const YEAR = 365.25
const AMBER = '#ffb454'
const SUN = '#ffc46b'
const TINTS = ['#ffffff', '#cfe0ff', '#a9c6ff', '#fff1d6', '#ffd9a8']
const INTRO = 'Three of these lights are planets. Move time, then click the ones that drift.'

const orbit = (radius: number, phase: number, tilt: number, node: number): Orbit => ({
  radius,
  rate: (360 / (YEAR * radius ** 1.5)) * DEG,
  phase: phase * DEG,
  tilt: tilt * DEG,
  node: node * DEG,
})

// a made-up system: you stand on the first body and look outward
const YOU = orbit(1, 0, 0, 0)
const WORLDS = [
  { ...orbit(1.72, -9, 5, 121), size: 1.5, tint: '#fff1d6' },
  { ...orbit(2.65, 9, 9, -4), size: 1.12, tint: '#ffffff' },
  { ...orbit(4.1, 20, 8, 94), size: 0.92, tint: '#cfe0ff' },
]

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const mix = (a: Vec, b: Vec, t: number): Vec => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
const norm = (a: Vec): Vec => {
  const length = Math.hypot(a[0], a[1], a[2])
  return [a[0] / length, a[1] / length, a[2] / length]
}

/** Where a body is on a given day, with the sun at the origin. */
function place(body: Orbit, day: number): Vec {
  const angle = body.phase + body.rate * (day - MID) - body.node
  const x = Math.cos(angle) * body.radius
  const y = Math.sin(angle) * body.radius
  const cos = Math.cos(body.node)
  const sin = Math.sin(body.node)
  const flat = y * Math.cos(body.tilt)
  return [x * cos - flat * sin, x * sin + flat * cos, y * Math.sin(body.tilt)]
}

function scatter(): Star[] {
  const next = rng(4242)
  return Array.from({ length: 2300 }, (): Star => {
    const z = next() * 2 - 1
    const around = next() * TURN
    const flat = Math.sqrt(1 - z * z)
    const bright = next()
    return {
      dir: [flat * Math.cos(around), flat * Math.sin(around), z],
      size: 0.34 + 1.55 * bright ** 9 + 0.5 * bright ** 2,
      alpha: 0.28 + 0.72 * bright ** 1.6,
      tint: TINTS[Math.floor(next() ** 1.4 * 5)],
      twinkle: next() * 6.28,
    }
  })
}

const STARS = scatter()

/** A soft round glow in one colour, drawn once and stamped for every light. */
function glowSprite(tint: string) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 128
  const ctx = sprite.getContext('2d')
  if (!ctx) throw new Error('no 2d canvas here')
  const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  fade.addColorStop(0, tint)
  fade.addColorStop(0.09, tint)
  fade.addColorStop(0.16, `${tint}66`)
  fade.addColorStop(0.38, `${tint}1c`)
  fade.addColorStop(1, `${tint}00`)
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 128, 128)
  return sprite
}

function camera(width: number, height: number, day: number, zoom: number): Camera {
  const out = smooth(zoom)
  const wide = width > 767
  const far: Vec = wide ? [-5.6, -4.4, 6.6] : [-6.6, -5.2, 9.4]
  const eye = mix(place(YOU, day), far, out)
  const forward = norm(mix([1, 0, 0], norm(sub([0.35, 0.1, 0], far)), out))
  const right = norm(cross(forward, [0, 0, 1]))
  const up = cross(right, forward)
  const scale = ((width * 0.5) / Math.tan((wide ? 47 : 33) * DEG)) * lerp(1, wide ? 1.12 : 1.5, out)
  const cx = width * lerp(0.5, wide ? 0.6 : 0.5, out)
  const cy = height * lerp(wide ? 0.4 : 0.5, wide ? 0.37 : 0.5, out)
  const dir = (d: Vec): Spot | null => {
    const depth = dot(d, forward)
    return depth > 0.05 ? { x: cx + (dot(d, right) / depth) * scale, y: cy - (dot(d, up) / depth) * scale } : null
  }
  return { out, dir, point: (p) => dir(sub(p, eye)) }
}

/** Strokes a line through the spots, lifting the pen wherever one is behind the camera. */
function trace(ctx: CanvasRenderingContext2D, spots: (Spot | null)[], color: string, alpha: number, dash: number[] = []) {
  ctx.beginPath()
  let down = false
  for (const spot of spots) {
    if (!spot) {
      down = false
      continue
    }
    if (down) ctx.lineTo(spot.x, spot.y)
    else ctx.moveTo(spot.x, spot.y)
    down = true
  }
  ctx.setLineDash(dash)
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.setLineDash([])
}

export function mount(root: HTMLElement): () => void {
  const s = scope()
  const canvas = pick<HTMLCanvasElement>(root, '#cs')
  const title = pick(root, '.ttl')
  const controls = pick(root, '.ctl')
  const line = pick(root, '#say')
  const range = pick<HTMLInputElement>(root, '#sl')
  const dayLabel = pick(root, '#dy')
  const countLabel = pick(root, '#ct')
  const reveal = pick<HTMLButtonElement>(root, '#rv')

  const still = reducedMotion()
  const font = `13px ${face('mono')}`
  const glow = new Map([...TINTS, SUN].map((tint) => [tint, glowSprite(tint)]))
  const planets: Planet[] = WORLDS.map((world, i) => ({ ...world, no: i + 1, picked: false, found: 0 }))

  let day = 62
  let goal = 62
  let drift = 1
  let zoom = 0
  let open = false
  let touched = still
  let clock = 0
  let width = 0
  let height = 0
  let hush: Box[] = []
  let seen: Light[] = []
  let miss: (Spot & { alpha: number }) | null = null
  let drag: { x: number; goal: number; moved: number } | null = null

  const ctx = fit(s, canvas, (w, h) => {
    width = w
    height = h
    const frame = canvas.getBoundingClientRect()
    hush = [title, controls].map((el) => {
      const box = el.getBoundingClientRect()
      return { left: box.left - frame.left, right: box.right - frame.left, top: box.top - frame.top, bottom: box.bottom - frame.top }
    })
    draw()
  })

  // how bright a light may be here: dimmed to a tenth under the title and the controls
  function quiet(x: number, y: number) {
    let level = 1
    for (const box of hush) {
      const dx = Math.max(box.left - x, 0, x - box.right)
      const dy = Math.max(box.top - y, 0, y - box.bottom)
      level = Math.min(level, clamp(Math.hypot(dx, dy) / 46, 0.1, 1))
    }
    return level
  }

  function shine(x: number, y: number, size: number, tint: string, alpha: number) {
    const sprite = glow.get(tint)
    if (!sprite) return
    const side = size * 13
    ctx.globalAlpha = alpha
    ctx.drawImage(sprite, x - side / 2, y - side / 2, side, side)
  }

  function drawStars(cam: Camera) {
    for (const star of STARS) {
      const p = cam.dir(star.dir)
      if (!p || p.x < -9 || p.x > width + 9 || p.y < -9 || p.y > height + 9) continue
      const flicker = still ? 1 : 1 - 0.16 * Math.sin(clock * 1.7 + star.twinkle) ** 2
      shine(p.x, p.y, star.size, star.tint, star.alpha * quiet(p.x, p.y) * lerp(1, 0.5, cam.out) * flicker)
      if (star.alpha > 0.4) seen.push({ ...p, planet: null })
    }
  }

  function drawOrbits(cam: Camera) {
    for (const body of [YOU, ...planets]) {
      const lap = (2 * Math.PI) / body.rate
      const ring = Array.from({ length: 121 }, (_, i) => cam.point(place(body, MID + (i / 120) * lap)))
      trace(ctx, ring, '#8f9cc0', 0.5 * cam.out)
    }
  }

  // the line a found planet draws across your sky, 95 days either side of today
  function drawTrail(cam: Camera, planet: Planet) {
    const steps: (Spot | null)[] = []
    for (let d = Math.max(0, day - 95); d <= Math.min(SPAN, day + 95); d += 2) {
      steps.push(cam.dir(sub(place(planet, d), place(YOU, d))))
    }
    trace(ctx, steps, AMBER, 0.75 * (1 - cam.out) * planet.found, [2, 5])
  }

  function drawMark(p: Spot, planet: Planet, strength: number) {
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = strength
    ctx.strokeStyle = AMBER
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(p.x, p.y, 13 + 22 * (1 - strength), 0, TURN)
    ctx.stroke()
    ctx.fillStyle = '#ffcf8f'
    ctx.font = font
    ctx.fillText(`planet ${planet.no}`, p.x + 20, p.y + 4)
    ctx.globalCompositeOperation = 'lighter'
  }

  function drawPlanet(cam: Camera, planet: Planet, me: Spot | null) {
    const p = cam.point(place(planet, day))
    if (!p) return
    seen.push({ ...p, planet })
    if (planet.found && cam.out < 0.02) drawTrail(cam, planet)
    if (cam.out > 0.5 && me) trace(ctx, [me, p], AMBER, (cam.out - 0.5) * 0.7, [3, 5])
    shine(p.x, p.y, lerp(planet.size, 2.1, cam.out), planet.tint, 0.95 * lerp(quiet(p.x, p.y), 1, cam.out))
    const strength = Math.max(planet.found, cam.out)
    if (strength > 0) drawMark(p, planet, strength)
  }

  function drawYou(me: Spot, strength: number) {
    ctx.globalCompositeOperation = 'source-over'
    shine(me.x, me.y, 1.7, '#cfe0ff', 1)
    ctx.globalAlpha = strength
    ctx.fillStyle = '#cfe0ff'
    ctx.font = font
    ctx.fillText('you', me.x + 12, me.y + 4)
  }

  function drawMiss(at: Spot, alpha: number) {
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = alpha
    ctx.strokeStyle = '#8b93a6'
    ctx.lineWidth = 1.2
    ctx.setLineDash([3, 4])
    ctx.beginPath()
    ctx.arc(at.x, at.y, 13, 0, TURN)
    ctx.stroke()
    ctx.setLineDash([])
  }

  function draw() {
    if (!width) return
    const cam = camera(width, height, day, zoom)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'lighter'
    seen = []
    drawStars(cam)
    if (cam.out > 0) drawOrbits(cam)
    if (cam.out > 0.02) {
      const sun = cam.point([0, 0, 0])
      if (sun) shine(sun.x, sun.y, 9 * cam.out, SUN, cam.out)
    }
    const me = cam.point(place(YOU, day))
    for (const planet of planets) drawPlanet(cam, planet, me)
    if (cam.out > 0.5 && me) drawYou(me, (cam.out - 0.5) * 2)
    if (miss) drawMiss(miss, miss.alpha)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  const found = () => planets.filter((planet) => planet.picked).length
  const say = (text: string) => {
    line.textContent = text
  }
  const write = (el: HTMLElement, text: string) => {
    if (el.textContent !== text) el.textContent = text
  }
  const label = () => {
    write(dayLabel, `day ${Math.round(day)}`)
    range.value = String(day)
    range.style.setProperty('--p', `${(day / SPAN) * 100}%`)
    write(countLabel, open ? '' : `${found()} of 3 found`)
    write(reveal, open ? 'back to the sky' : 'show me')
  }

  const wake = loop(s, root, (dt) => {
    clock += dt
    if (!touched) {
      goal += drift * dt * 5
      if (goal > 92) drift = -1
      if (goal < 50) drift = 1
    }
    day += (goal - day) * (1 - Math.exp(-dt * 11))
    zoom = still ? (open ? 1 : 0) : clamp(zoom + ((open ? 1 : -1) * dt) / 2.4)
    for (const planet of planets) {
      if (planet.picked && planet.found < 1) planet.found = Math.min(1, planet.found + dt * 3)
    }
    if (miss && (miss.alpha -= dt * 0.9) <= 0) miss = null
    draw()
    label()
    if (!still) return true
    return Math.abs(goal - day) > 0.02 || !!miss || planets.some((planet) => planet.picked && planet.found < 1)
  })

  // the light a tap landed on: within 20px, and a planet reaches 10px further than a star
  const lightAt = (x: number, y: number) => {
    let best: Light | null = null
    let reach = 20
    for (const light of seen) {
      const gap = Math.hypot(light.x - x, light.y - y) - (light.planet ? 10 : 0)
      if (gap >= reach) continue
      best = light
      reach = gap
    }
    return best
  }

  const choose = (planet: Planet) => {
    planet.picked = true
    if (found() < 3) {
      say(`Yes, that’s a planet. ${3 - found()} to go.`)
      return
    }
    say('That’s all three. Here’s the system they’re in.')
    s.after(900, () => {
      open = true
      wake()
    })
  }

  s.on(range, 'input', () => {
    touched = true
    goal = +range.value
    wake()
  })

  s.on(canvas, 'pointerdown', (e) => {
    drag = { x: e.clientX, goal, moved: 0 }
    canvas.setPointerCapture(e.pointerId)
  })
  s.on(canvas, 'pointermove', (e) => {
    if (!drag) return
    const dx = e.clientX - drag.x
    drag.moved = Math.max(drag.moved, Math.abs(dx))
    if (drag.moved <= 6) return
    touched = true
    goal = clamp(drag.goal + dx * 0.22, 0, SPAN)
    wake()
  })
  s.on(canvas, 'pointercancel', () => {
    drag = null
  })
  s.on(canvas, 'pointerup', (e) => {
    const tap = drag !== null && drag.moved <= 6
    drag = null
    if (!tap || open) return
    const frame = canvas.getBoundingClientRect()
    const light = lightAt(e.clientX - frame.left, e.clientY - frame.top)
    if (!light) return
    if (light.planet) choose(light.planet)
    else {
      miss = { x: light.x, y: light.y, alpha: 1 }
      say('That one’s a star. Move time and watch what drifts.')
    }
    wake()
  })

  s.on(reveal, 'click', () => {
    open = !open
    for (const planet of planets) {
      planet.picked = open
      if (!open) planet.found = 0
    }
    say(open ? 'Three planets, a star, and you on the inside looking out.' : INTRO)
    wake()
  })

  s.onEnd(() => {
    say(INTRO)
    dayLabel.textContent = ''
    countLabel.textContent = ''
    reveal.textContent = 'show me'
    range.value = range.defaultValue
    range.style.removeProperty('--p')
    if (!range.style.length) range.removeAttribute('style')
    // dropping the size empties the canvas and gives its memory back now; same for the sprites
    canvas.removeAttribute('width')
    canvas.removeAttribute('height')
    for (const sprite of glow.values()) sprite.width = sprite.height = 0
  })

  document.fonts.ready.then(() => {
    if (!s.alive) return
    draw()
    label()
  })
  return s.end
}
