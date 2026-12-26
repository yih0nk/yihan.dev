import { clamp, fit, lerp, loop, pick, reducedMotion, scope, smooth } from './kit'

type Scene = 'ball' | 'hop' | 'trot'

interface Run {
  test: string
  scores: (number | null)[]
  best: number
  minutes: number
}

// three requests from the hackathon with their real tests and scores out of 10; null is a try that crashed
const RUNS: Record<Scene, Run> = {
  ball: {
    test: 'the ball ends up in the goal, and the robot never falls over.',
    scores: [4, 4, 7, 4, 8, 7, 7, 4],
    best: 4,
    minutes: 12,
  },
  hop: {
    test: 'front and back feet are both off the ground a quarter of the time, without falling.',
    scores: [6, 8, 5, 6, 7, 7, 7, 7],
    best: 1,
    minutes: 9,
  },
  trot: {
    test: 'at least 0.8 metres a second in a straight line, without falling.',
    scores: [7, 8, 7, 7, null, 8, 8, 8],
    best: 1,
    minutes: 17,
  },
}
const SCENES: Scene[] = ['ball', 'hop', 'trot']

// the robot is drawn from the side and measured in metres
const THIGH = 0.2
const SHIN = 0.2
const HIP_SPAN = 0.42
const HIP_HEIGHT = 0.3
const BALL_RADIUS = 0.13
const BALL_START = -0.55
const GOAL_X = 1.15
const WALK_SPEED = 0.5
// legs in drawing order: far front, far back, near front, near back; diagonal pairs step together
const GAIT = [0, 0.5, 0.5, 0]
// the moment of each scene that is shown when motion is turned off
const STILL: Record<Scene, number> = { ball: 3.1, hop: 0.56, trot: 0.12 }
const TURN = Math.PI * 2

type Point = [x: number, y: number]

interface Pose {
  feet: Point[]
  body: number
  hip: number
  camera: number
  ball: { x: number; spin: number } | null
  alpha: number
}

// one foot through a stride: back along the ground for the first half, lifted and swung forward for the second
function stride(phase: number, length: number, lift: number, amount = 1): Point {
  const p = phase % 1
  if (p < 0.5) return [(length / 2 - length * p * 2) * amount, 0]
  const swing = (p - 0.5) * 2
  return [(-length / 2 + length * swing) * amount, lift * Math.sin(Math.PI * swing) * amount]
}

function poseTrot(t: number): Pose {
  const phase = t / 0.36
  const x = 1.22 * t
  return {
    feet: GAIT.map((offset) => stride(phase + offset, 0.22, 0.075)),
    body: x,
    hip: HIP_HEIGHT + 0.012 * Math.sin(phase * 4 * Math.PI),
    camera: x,
    ball: null,
    alpha: 1,
  }
}

// one hop: crouch, push off, fly with the legs tucked, land, stand back up
function poseHop(t: number): Pose {
  const p = (t / 1.1) % 1
  let hip = HIP_HEIGHT
  let air = 0
  if (p < 0.22) hip = lerp(HIP_HEIGHT, 0.2, smooth(p / 0.22))
  else if (p < 0.3) hip = lerp(0.2, 0.36, smooth((p - 0.22) / 0.08))
  else if (p < 0.72) {
    const u = (p - 0.3) / 0.42
    hip = 0.36 + 0.9 * u * (1 - u)
    air = Math.max(0, hip - lerp(0.36, 0.25, Math.sin(Math.PI * u)))
  } else if (p < 0.82) hip = lerp(0.36, 0.22, smooth((p - 0.72) / 0.1))
  else hip = lerp(0.22, HIP_HEIGHT, smooth((p - 0.82) / 0.18))
  return { feet: GAIT.map((): Point => [0, air]), body: 0, hip, camera: 0, ball: null, alpha: 1 }
}

// walks up to the ball, pushes it into the goal, waits there, then fades out and starts over
function poseBall(t: number): Pose {
  const lap = 7.2
  const arrives = 4.02
  const time = t % lap
  const walked = Math.min(time, arrives)
  const body = -1.35 + WALK_SPEED * walked
  const nose = body + HIP_SPAN / 2 + 0.155
  const x = Math.max(BALL_START, nose + BALL_RADIUS)
  // the steps shrink to nothing over the last 0.3 s of the walk
  const amount = clamp((arrives - time) / 0.3)
  const phase = walked / 0.56
  return {
    feet: GAIT.map((offset) => stride(phase + offset, 0.14, 0.05, amount)),
    body,
    hip: HIP_HEIGHT + 0.008 * Math.sin(phase * 4 * Math.PI) * amount,
    camera: 0,
    ball: { x, spin: (x - BALL_START) / BALL_RADIUS },
    alpha: Math.min(clamp(time / 0.4), clamp((lap - time) / 0.4)),
  }
}

const POSE: Record<Scene, (t: number) => Pose> = { ball: poseBall, hop: poseHop, trot: poseTrot }

/** Where the scene lands on the canvas: metres in, pixels out. */
interface View {
  ctx: CanvasRenderingContext2D
  width: number
  scale: number
  floor: number
  toX: (metres: number) => number
  toY: (metres: number) => number
}

function dot(v: View, x: number, y: number, radius: number, color: string) {
  v.ctx.fillStyle = color
  v.ctx.beginPath()
  v.ctx.arc(v.toX(x), v.toY(y), radius * v.scale, 0, TURN)
  v.ctx.fill()
}

function drawFloor(v: View, camera: number) {
  const { ctx, width, floor } = v
  ctx.strokeStyle = 'rgba(255,255,255,.22)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, floor)
  ctx.lineTo(width, floor)
  // a tick every half metre, so the floor can be seen sliding past under the trot
  const first = Math.floor((camera - width / 2 / v.scale) / 0.5) * 0.5
  for (let m = first; v.toX(m) < width; m += 0.5) {
    ctx.moveTo(v.toX(m), floor)
    ctx.lineTo(v.toX(m), floor + 7)
  }
  ctx.stroke()
}

function drawGoal(v: View) {
  v.ctx.fillStyle = '#35b866'
  v.ctx.beginPath()
  v.ctx.ellipse(v.toX(GOAL_X), v.floor + 1, 0.42 * v.scale, Math.max(3, 0.03 * v.scale), 0, 0, TURN)
  v.ctx.fill()
}

// the shadow shrinks and fades while the feet are off the ground
function drawShadow(v: View, pose: Pose) {
  const air = clamp(pose.feet[0][1] * 3)
  v.ctx.fillStyle = `rgba(0,0,0,${0.3 - 0.14 * air})`
  v.ctx.beginPath()
  v.ctx.ellipse(v.toX(pose.body), v.floor + 4, (HIP_SPAN / 2 + 0.14) * v.scale * (1 - 0.25 * air), 0.022 * v.scale, 0, 0, TURN)
  v.ctx.fill()
}

// a two-part leg from hip to foot, with the knee bent backwards
function drawLeg(v: View, pose: Pose, i: number, color: string, jointColor: string) {
  const { ctx, scale, toX, toY } = v
  const hipX = pose.body + (i % 2 ? -HIP_SPAN / 2 : HIP_SPAN / 2)
  const hipY = pose.hip
  const targetX = hipX + 0.02 + pose.feet[i][0]
  const targetY = pose.feet[i][1] + 0.024
  const dx = targetX - hipX
  const dy = targetY - hipY
  // a foot placed further away than the leg can reach is pulled in, just short of straight
  const reach = Math.min(Math.hypot(dx, dy), THIGH + SHIN - 0.004)
  const aim = Math.atan2(dy, dx)
  const bend = aim - Math.acos((THIGH * THIGH + reach * reach - SHIN * SHIN) / (2 * THIGH * reach))
  const kneeX = hipX + THIGH * Math.cos(bend)
  const kneeY = hipY + THIGH * Math.sin(bend)
  const footX = hipX + reach * Math.cos(aim)
  const footY = hipY + reach * Math.sin(aim)
  ctx.strokeStyle = color
  ctx.lineWidth = 0.05 * scale
  ctx.beginPath()
  ctx.moveTo(toX(hipX), toY(hipY))
  ctx.lineTo(toX(kneeX), toY(kneeY))
  ctx.stroke()
  ctx.lineWidth = 0.028 * scale
  ctx.beginPath()
  ctx.moveTo(toX(kneeX), toY(kneeY))
  ctx.lineTo(toX(footX), toY(footY))
  ctx.stroke()
  dot(v, footX, footY, 0.024, color)
  dot(v, kneeX, kneeY, 0.017, jointColor)
  dot(v, hipX, hipY, 0.03, jointColor)
}

// the trunk, then the head with its eye
function drawBody(v: View, pose: Pose) {
  const { ctx, scale, toX, toY } = v
  ctx.fillStyle = '#dfe2e6'
  ctx.beginPath()
  ctx.roundRect(toX(pose.body - HIP_SPAN / 2 - 0.075), toY(pose.hip + 0.09), (HIP_SPAN + 0.15) * scale, 0.125 * scale, 0.045 * scale)
  ctx.fill()
  ctx.beginPath()
  ctx.roundRect(toX(pose.body + HIP_SPAN / 2 + 0.03), toY(pose.hip + 0.075), 0.125 * scale, 0.1 * scale, 0.035 * scale)
  ctx.fill()
  dot(v, pose.body + HIP_SPAN / 2 + 0.115, pose.hip + 0.03, 0.014, '#15171a')
}

// the ball, with a lighter spot that turns as it rolls
function drawBall(v: View, x: number, spin: number) {
  dot(v, x, BALL_RADIUS, BALL_RADIUS, '#ff8a2a')
  const spotX = x + BALL_RADIUS * 0.5 * Math.cos(spin)
  const spotY = BALL_RADIUS - BALL_RADIUS * 0.5 * Math.sin(spin)
  v.ctx.fillStyle = '#ffb46b'
  v.ctx.beginPath()
  v.ctx.arc(v.toX(spotX), v.toY(spotY), BALL_RADIUS * v.scale * 0.2, 0, TURN)
  v.ctx.fill()
}

function paint(ctx: CanvasRenderingContext2D, width: number, height: number, scene: Scene, t: number) {
  const pose = POSE[scene](t)
  // pixels per metre: the ball scene needs a wider view, to fit the walk to the goal
  const scale = Math.min(height / 0.86, width / (scene === 'ball' ? 3.3 : 1.7))
  const floor = height * 0.8
  const v: View = {
    ctx,
    width,
    scale,
    floor,
    toX: (metres) => width / 2 + (metres - pose.camera) * scale,
    toY: (metres) => floor - metres * scale,
  }
  ctx.clearRect(0, 0, width, height)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  drawFloor(v, pose.camera)
  ctx.globalAlpha = pose.alpha
  if (scene === 'ball') drawGoal(v)
  drawShadow(v, pose)
  drawLeg(v, pose, 0, '#6c727a', '#565b62')
  drawLeg(v, pose, 1, '#6c727a', '#565b62')
  drawBody(v, pose)
  drawLeg(v, pose, 2, '#f6f7f8', '#aab0b8')
  drawLeg(v, pose, 3, '#f6f7f8', '#aab0b8')
  if (pose.ball) drawBall(v, pose.ball.x, pose.ball.spin)
  ctx.globalAlpha = 1
}

// one bar of the score chart, kept down until its try comes in
function bar(run: Run, i: number) {
  const score = run.scores[i]
  const label = `try ${i + 1}: ${score === null ? 'crashed' : `${score} of 10`}`
  const classes = `wait${i === run.best ? ' best' : ''}${score === null ? ' x' : ''}`
  return `<li class="${classes}" style="--h:${(score ?? 0) * 10}%" title="${label}" aria-label="${label}"><i></i></li>`
}

export function mount(root: HTMLElement): () => void {
  const s = scope()
  const canvas = pick<HTMLCanvasElement>(root, '#cv')
  const busy = pick(root, '#busy')
  const tries = pick(root, '#tries')
  const kept = pick(root, '#kept')
  const caption = pick(root, '#tt')
  const asks = SCENES.map((scene) => ({ scene, button: pick(root, `[data-run="${scene}"]`) }))
  const still = reducedMotion()
  let scene: Scene = 'ball'
  let t = 0
  let width = 0
  let height = 0
  let job = 0

  const ctx = fit(s, canvas, (w, h) => {
    width = w
    height = h
    draw()
  })

  function draw() {
    if (width) paint(ctx, width, height, scene, t)
  }

  const wait = (ms: number) => new Promise<void>((resolve) => s.after(still ? 0 : ms, resolve))

  // fills in the readouts for a request, with every bar still down
  function announce(next: Scene) {
    const run = RUNS[next]
    for (const ask of asks) ask.button.setAttribute('aria-pressed', String(ask.scene === next))
    caption.textContent = `the test: ${run.test}`
    tries.innerHTML = run.scores.map((_, i) => bar(run, i)).join('')
    kept.classList.add('wait')
    const best = run.scores[run.best]
    kept.innerHTML = `<b>${best} of 10</b> for the best of eight tries. Claude watches each one and scores it. ${run.minutes} minutes in all.`
    return [...tries.children]
  }

  // the pretend training: four tries come in, a pause for the rewrite, then four more; false if it was cut short
  async function train(bars: Element[], current: () => boolean) {
    canvas.classList.add('off')
    busy.hidden = false
    busy.textContent = 'training four robots…'
    await wait(350)
    for (const [i, el] of bars.entries()) {
      if (!current()) return false
      if (i === 4) {
        busy.textContent = 'rewriting, then four more…'
        await wait(450)
        if (!current()) return false
      }
      el.classList.remove('wait')
      await wait(210)
    }
    return current()
  }

  // shows the kept result and has the robot act it out from the start
  function perform(next: Scene, bars: Element[]) {
    for (const el of bars) el.classList.remove('wait')
    kept.classList.remove('wait')
    scene = next
    t = still ? STILL[next] : 0
    canvas.classList.remove('off')
    busy.hidden = true
    draw()
  }

  // a newer request takes over from one that is still training
  async function request(next: Scene) {
    const id = ++job
    const bars = announce(next)
    if (await train(bars, () => s.alive && id === job)) perform(next, bars)
  }

  if (!still) {
    loop(s, canvas, (dt) => {
      t += dt
      draw()
    })
  }
  for (const ask of asks) s.on(ask.button, 'click', () => void request(ask.scene))
  // put the markup back the way it was, so a second mount starts clean
  s.onEnd(() => {
    for (const ask of asks) ask.button.removeAttribute('aria-pressed')
    caption.textContent = ''
    tries.replaceChildren()
    kept.replaceChildren()
    kept.classList.remove('wait')
    busy.hidden = true
    busy.textContent = ''
    canvas.classList.remove('off')
    canvas.removeAttribute('width')
    canvas.removeAttribute('height')
  })

  // the page opens on the first request, already trained
  perform('ball', announce('ball'))
  return s.end
}
