import { clamp, fit, loop, pick, reducedMotion, rng, scope, slider, type Scope } from './kit'

// Real roads, taxi zones and ride counts; riders choose with the project's rule (price and wait). Where each company's cars wait is made up.

type Point = [number, number]
type Pair = [number, number]

interface RoadFile {
  nodes: number[]
  edges: number[][]
}

interface ZoneFile {
  zones: { w: number; m: number; c: Point; p: number[][] }[]
  edge: number[]
}

interface Road {
  from: number
  to: number
  // 0 for the smallest streets up to 3 for the biggest
  size: number
  line: Point[]
  // how far along the road each point of its line is
  marks: number[]
  length: number
  // the taxi zone it runs through, or -1
  zone: number
}

interface Zone {
  // the share of all rides that start here
  weight: number
  fare: number
  wait: Pair
  outline: number[][]
  roads: number
  // orange's share of riders here: as drawn, and where it is heading
  now: number
  to: number
}

interface Car {
  company: number
  road: number
  along: number
  // the car has a rider while its company's share of the zone is above this
  threshold: number
  glow: number
  tail: Point[]
}

interface Ping {
  at: Point
  company: number
  age: number
}

interface Totals {
  share: Pair
  earn: Pair
  wins: number
}

interface Traffic {
  cars: Car[]
  pings: Ping[]
  step(dt: number): void
}

interface ZoneShape {
  area: Path2D
  small: Path2D
  big: Path2D
}

interface View {
  width: number
  height: number
  phone: boolean
  place: (p: Point) => Point
  base: HTMLCanvasElement
  tint: HTMLCanvasElement
  ink: CanvasRenderingContext2D
  shapes: ZoneShape[]
}

const COLOURS = ['#ff8a5c', '#38bdf8']
const NAMES = ['orange', 'blue']
const CAR_COUNT = 800
// where along the island each company's cars wait
const HOME: Pair = [4300, 15200]
const FULL_TURN = 6.2832

const getJson = <T>(name: string, signal: AbortSignal) =>
  fetch(`/demos/${name}.json`, { signal }).then((response) => response.json() as Promise<T>)

function readRoads(map: RoadFile, zoneOf: number[]): Road[] {
  const node = (n: number): Point => [map.nodes[n * 2], map.nodes[n * 2 + 1]]
  return map.edges.map((edge, n) => {
    const [from, to, size] = edge
    const line = [node(from)]
    for (let i = 3; i < edge.length; i += 2) line.push([edge[i], edge[i + 1]])
    line.push(node(to))
    const marks = [0]
    let length = 0
    for (let i = 1; i < line.length; i++) {
      length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
      marks.push(length)
    }
    return { from, to, size, line, marks, length, zone: zoneOf[n] }
  })
}

// each zone: the average fare from its real trip length, and how long a car from each company takes to arrive
function readZones(geo: ZoneFile, roads: Road[]): Zone[] {
  const zones = geo.zones.map(
    (zone): Zone => ({
      weight: zone.w,
      fare: 2.5 + 0.5 * zone.m,
      wait: [2 + Math.abs(zone.c[0] - HOME[0]) / 1500, 2 + Math.abs(zone.c[0] - HOME[1]) / 1500],
      outline: zone.p,
      roads: 0,
      now: 0.5,
      to: 0.5,
    }),
  )
  for (const road of roads) if (road.zone >= 0) zones[road.zone].roads++
  return zones
}

// the project's rule: the chance a rider in this zone picks orange, from the gap in price and the gap in wait
const orangeChance = (zone: Zone, price: Pair) =>
  1 / (1 + Math.exp(zone.fare * (price[0] - price[1]) + 0.2 * (zone.wait[0] - zone.wait[1])))

function totals(zones: Zone[], price: Pair): Totals {
  const sum: Totals = { share: [0, 0], earn: [0, 0], wins: 0 }
  for (const zone of zones) {
    const p = orangeChance(zone, price)
    sum.share[0] += zone.weight * p
    sum.share[1] += zone.weight * (1 - p)
    sum.earn[0] += 100 * zone.weight * p * zone.fare * price[0]
    sum.earn[1] += 100 * zone.weight * (1 - p) * zone.fare * price[1]
    if (p > 0.5) sum.wins++
  }
  return sum
}

function pointAlong(road: Road, distance: number): Point {
  const { line, marks } = road
  let i = 1
  while (i < marks.length - 1 && marks[i] < distance) i++
  const a = line[i - 1]
  const b = line[i]
  const t = clamp((distance - marks[i - 1]) / (marks[i] - marks[i - 1] || 1))
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

const heading = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0])

/** The cars: they drive the zones' streets and light up while they carry a rider. */
function traffic(roads: Road[], zones: Zone[]): Traffic {
  const random = rng(77)
  const drivable = (road: Road) => road.zone >= 0 && road.length > 1
  const exits = new Map<number, number[]>()
  roads.forEach((road, i) => {
    if (!drivable(road)) return
    const list = exits.get(road.from)
    if (list) list.push(i)
    else exits.set(road.from, [i])
  })
  // a road that ends where no other road starts is left out
  const open = roads.map((_, i) => i).filter((i) => drivable(roads[i]) && exits.has(roads[i].to))
  const isOpen = new Set(open)
  const anyRoad = () => open[Math.floor(random() * open.length)]

  // at the end of a road a car mostly keeps straight on, with some chance and a pull towards bigger roads
  const nextRoad = (road: Road) => {
    const ways = (exits.get(road.to) ?? []).filter((i) => isOpen.has(i))
    const onward = ways.filter((i) => roads[i].to !== road.from)
    const choices = onward.length ? onward : ways
    if (!choices.length) return anyRoad()
    const going = heading(road.line[road.line.length - 2], road.line[road.line.length - 1])
    let best = choices[0]
    let bestScore = -9
    for (const i of choices) {
      const turn = heading(roads[i].line[0], roads[i].line[1])
      const score = Math.cos(turn - going) + random() * 1.15 + roads[i].size * 0.12
      if (score > bestScore) {
        bestScore = score
        best = i
      }
    }
    return best
  }

  const cars = Array.from({ length: CAR_COUNT }, (_, i): Car => {
    const road = anyRoad()
    return { company: i % 2, road, along: random() * roads[road].length, threshold: random(), glow: 0, tail: [] }
  })
  let clock = 0

  const drive = (car: Car, dt: number, mark: boolean) => {
    let road = roads[car.road]
    car.along += dt * (car.glow > 0.5 ? 330 : 120) * (1 + road.size * 0.3)
    for (let hops = 0; car.along > road.length && hops < 6; hops++) {
      car.along -= road.length
      car.road = nextRoad(road)
      road = roads[car.road]
    }
    car.along = Math.min(car.along, road.length)
    if (mark) {
      car.tail.push(pointAlong(road, car.along))
      if (car.tail.length > 11) car.tail.shift()
    }
    const zone = zones[road.zone]
    const share = car.company ? 1 - zone.now : zone.now
    const busy = car.threshold < share * 0.92
    if (busy && car.glow < 0.1 && car.tail.length && self.pings.length < 26) {
      self.pings.push({ at: car.tail[car.tail.length - 1], company: car.company, age: 0 })
    }
    car.glow = clamp(car.glow + (busy ? dt : -dt) * 3.2)
  }

  const self: Traffic = {
    cars,
    pings: [],
    step(dt) {
      clock += dt
      // tails grow a point at a time, about twenty times a second
      const mark = clock > 0.05
      if (mark) clock = 0
      for (const car of cars) drive(car, dt, mark)
      self.pings = self.pings.filter((ping) => (ping.age += dt * 1.5) < 1)
    },
  }
  return self
}

function layer(width: number, height: number, ratio: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width * ratio
  canvas.height = height * ratio
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no 2d canvas here')
  ctx.scale(ratio, ratio)
  return { canvas, ctx }
}

function start(s: Scope, root: HTMLElement, map: RoadFile, geo: ZoneFile) {
  const roads = readRoads(map, geo.edge)
  const zones = readZones(geo, roads)
  const fleet = traffic(roads, zones)
  const meanFare = zones.reduce((sum, zone) => sum + zone.weight * zone.fare, 0)
  const still = reducedMotion()

  const canvas = pick<HTMLCanvasElement>(root, '#cs')
  const say = pick(root, '#say')
  const answer = pick(root, '#ans')
  const inputs = [0, 1].map((i) => pick<HTMLInputElement>(root, `#r${i}`))
  const readouts = [0, 1].map((i) => ({
    share: pick(root, `#s${i}`),
    price: pick(root, `#p${i}`),
    earn: pick(root, `#e${i}`),
  }))

  let view: View | null = null
  let price: Pair = [1, 1]
  // the company whose price moved last; the button lets the other one answer
  let last = 0
  let atFloor = false
  let touched = still
  let idle = 0
  let glide: { who: number; to: number } | null = null

  const ctx = fit(s, canvas, (width, height, ratio) => {
    const phone = width < 768
    const thick = phone ? 1.7 : 1
    const scale = phone ? width / 7400 : width / 20400
    const left = phone ? 5200 : 600
    const bottom = phone ? 11500 - (height - 252) / scale : 12050 - (height - 20) / scale
    const place = (p: Point): Point => [(p[0] - left) * scale, height - (p[1] - bottom) * scale]
    const trace = (path: Path2D, road: Road) => {
      road.line.forEach((p, i) => {
        const [x, y] = place(p)
        if (i) path.lineTo(x, y)
        else path.moveTo(x, y)
      })
    }

    // the streets outside the zones never change, so they are drawn once
    const base = layer(width, height, ratio)
    base.ctx.lineCap = 'round'
    base.ctx.lineJoin = 'round'
    for (let size = 0; size < 4; size++) {
      const path = new Path2D()
      for (const road of roads) if (road.size === size && road.zone < 0) trace(path, road)
      base.ctx.strokeStyle = `rgba(150,165,215,${[0.07, 0.09, 0.13, 0.18][size]})`
      base.ctx.lineWidth = [0.6, 0.8, 1.1, 1.6][size] * thick
      base.ctx.stroke(path)
    }

    const shapes = zones.map((zone): ZoneShape => {
      const area = new Path2D()
      for (const ring of zone.outline) {
        for (let i = 0; i < ring.length; i += 2) {
          const [x, y] = place([ring[i], ring[i + 1]])
          if (i) area.lineTo(x, y)
          else area.moveTo(x, y)
        }
        area.closePath()
      }
      return { area, small: new Path2D(), big: new Path2D() }
    })
    for (const road of roads) {
      if (road.zone >= 0) trace(road.size > 1 ? shapes[road.zone].big : shapes[road.zone].small, road)
    }

    const tint = layer(width, height, ratio)
    view = { width, height, phone, place, base: base.canvas, tint: tint.canvas, ink: tint.ctx, shapes }
    paint()
    draw()
  })

  // colours every street by who riders there would pick; a street nobody has won stays grey
  const paint = () => {
    if (!view) return
    const { ink, shapes } = view
    const thick = view.phone ? 1.7 : 1
    ink.clearRect(0, 0, view.width, view.height)
    ink.lineCap = 'round'
    ink.lineJoin = 'round'
    zones.forEach((zone, i) => {
      const { area, small, big } = shapes[i]
      const colour = COLOURS[zone.now > 0.5 ? 0 : 1]
      const lead = Math.min(1, Math.abs(zone.now - 0.5) * 2.3)
      ink.fillStyle = colour
      ink.globalAlpha = zone.roads > 24 ? 0.02 + 0.15 * lead : 0
      ink.fill(area)
      ink.strokeStyle = '#8d97b8'
      ink.globalAlpha = 0.3 * (1 - lead)
      ink.lineWidth = 0.7 * thick
      ink.stroke(small)
      ink.lineWidth = 1.3 * thick
      ink.stroke(big)
      ink.strokeStyle = colour
      ink.globalAlpha = 0.42 * lead
      ink.lineWidth = 0.7 * thick
      ink.stroke(small)
      ink.globalAlpha = 0.62 * lead
      ink.lineWidth = 1.3 * thick
      ink.stroke(big)
    })
    ink.globalAlpha = 1
  }

  const drawTails = (company: number, place: View['place'], big: number) => {
    for (let back = 0; back < 9; back++) {
      ctx.beginPath()
      for (const car of fleet.cars) {
        if (car.company !== company || car.glow < 0.5 || car.tail.length < back + 2) continue
        const a = car.tail[car.tail.length - 1 - back]
        const b = car.tail[car.tail.length - 2 - back]
        // a car that was set down on some other road leaves a gap, not a line across the map
        if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 900) continue
        ctx.moveTo(...place(a))
        ctx.lineTo(...place(b))
      }
      ctx.globalAlpha = 0.9 * (1 - back / 9) ** 1.5
      ctx.lineWidth = 2.2 * big
      ctx.stroke()
    }
  }

  // every car is a soft halo with a bright dot on top, sized by how lit it is
  const drawDots = (company: number, place: View['place'], big: number) => {
    const passes = [
      { radius: 6 * big, alpha: 0.2 },
      { radius: 2.3 * big, alpha: 1 },
    ]
    for (const { radius, alpha } of passes) {
      ctx.globalAlpha = alpha
      ctx.beginPath()
      for (const car of fleet.cars) {
        if (car.company !== company || car.glow <= 0.05 || !car.tail.length) continue
        const [x, y] = place(car.tail[car.tail.length - 1])
        const r = radius * car.glow
        ctx.moveTo(x + r, y)
        ctx.arc(x, y, r, 0, FULL_TURN)
      }
      ctx.fill()
    }
  }

  const draw = () => {
    if (!view) return
    const { width, height, place } = view
    const big = view.phone ? 1.5 : 1
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(view.base, 0, 0, width, height)
    ctx.drawImage(view.tint, 0, 0, width, height)
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineCap = 'round'
    for (const company of [0, 1]) {
      ctx.strokeStyle = COLOURS[company]
      ctx.fillStyle = COLOURS[company]
      drawTails(company, place, big)
      drawDots(company, place, big)
    }
    // a ring where a car has just picked a rider up
    for (const ping of fleet.pings) {
      const [x, y] = place(ping.at)
      ctx.globalAlpha = 1 - ping.age
      ctx.strokeStyle = COLOURS[ping.company]
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(x, y, 3 + ping.age * 17 * big, 0, FULL_TURN)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  const step = (dt: number) => {
    let far = 0
    for (const zone of zones) {
      zone.now += (zone.to - zone.now) * (1 - Math.exp(-dt * 7))
      far = Math.max(far, Math.abs(zone.to - zone.now))
    }
    if (far > 0.002) paint()
    fleet.step(dt)
  }

  // works the numbers out for the two prices and writes them, the sentence and the button
  const show = () => {
    const sum = totals(zones, price)
    for (const zone of zones) zone.to = orangeChance(zone, price)
    readouts.forEach((out, i) => {
      out.share.textContent = `${Math.round(sum.share[i] * 100)}%`
      out.price.textContent = `$${(meanFare * price[i]).toFixed(2)}`
      out.earn.textContent = `$${Math.round(sum.earn[i])}`
    })
    const gap = meanFare * (price[0] - price[1])
    const cheaper = gap < 0 ? 0 : 1
    const leads = cheaper ? zones.length - sum.wins : sum.wins
    atFloor = price[0] < 0.7505 && price[1] < 0.7505
    if (atFloor) {
      say.textContent = 'Both cut as low as they can. Same split, less money for each.'
      answer.textContent = 'start over'
    } else {
      say.textContent =
        Math.abs(gap) < 0.06
          ? 'Same price, so riders take the closer one.'
          : `${cheaper ? 'Blue' : 'Orange'} is $${Math.abs(gap).toFixed(2)} cheaper and leads ${leads} of ${zones.length} areas.`
      answer.textContent = `let ${NAMES[1 - last]} answer`
    }
    wake()
  }

  // the price on the slider that earns a company the most while the other one holds still
  const bestPrice = (who: number) => {
    let best = 1
    let most = 0
    for (let p = 0.75; p <= 1.2501; p += 0.005) {
      const trial: Pair = [price[0], price[1]]
      trial[who] = p
      const earned = totals(zones, trial).earn[who]
      if (earned > most) {
        most = earned
        best = p
      }
    }
    return best
  }

  const move = inputs.map((input, i) =>
    slider(s, input, (value) => {
      touched = true
      glide = null
      price[i] = value
      last = i
      show()
    }),
  )
  // a browser can bring a slider back to where it was left on an earlier visit; the demo always opens on its own prices
  move.forEach((to, i) => to(price[i]))

  s.on(answer, 'click', () => {
    touched = true
    if (atFloor) {
      price = [1, 1]
      move.forEach((to) => to(1))
      last = 0
      show()
      return
    }
    const who = 1 - last
    const to = bestPrice(who)
    glide = { who, to }
    last = who
    if (still) {
      price[who] = to
      move[who](to)
      glide = null
    }
    show()
  })

  const wake = loop(s, root, (dt) => {
    // until someone touches a control, orange's price drifts up and down by itself
    if (!touched) {
      idle += dt
      price[0] = 1 - 0.075 * Math.sin(idle * 0.55)
      move[0](price[0])
      show()
    }
    if (glide) {
      const { who, to } = glide
      const gap = to - price[who]
      price[who] = Math.abs(gap) < 0.002 ? to : price[who] + gap * (1 - Math.exp(-dt * 5))
      move[who](price[who])
      if (price[who] === to) glide = null
      show()
    }
    step(dt)
    draw()
    return !still || zones.some((zone) => Math.abs(zone.to - zone.now) > 0.003)
  })

  s.onEnd(() => {
    view = null
    canvas.removeAttribute('width')
    canvas.removeAttribute('height')
    for (const input of inputs) {
      input.value = input.defaultValue
      input.style.removeProperty('--p')
    }
    for (const el of [say, answer, ...readouts.flatMap((out) => [out.share, out.price, out.earn])]) el.textContent = ''
  })

  // open on a street already in motion: the colours settled and three seconds of driving behind every car
  show()
  for (const zone of zones) zone.now = zone.to
  for (let i = 0; i < 60; i++) step(0.05)
  paint()
  draw()
}

export function mount(root: HTMLElement): () => void {
  const s = scope()
  const request = new AbortController()
  s.onEnd(() => request.abort())
  Promise.all([getJson<RoadFile>('roads', request.signal), getJson<ZoneFile>('zones', request.signal)])
    .then(([map, geo]) => {
      if (s.alive) start(s, root, map, geo)
    })
    .catch((error: unknown) => {
      if (s.alive) console.error('the cars demo failed to start', error)
    })
  return s.end
}
