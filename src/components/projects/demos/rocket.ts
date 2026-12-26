import * as THREE from 'three'

import { clamp, lerp, loop, pick, reducedMotion, scope, smooth, type Scope } from './kit'

// the controllers saved during training were replayed in a simulator ahead of time; this only plays the recordings back

interface Part {
  name: string
  v: number
  f: number
}

interface Joint {
  name: string
  parent: string
  child: string
  at: [number, number, number]
  axis: [number, number, number]
}

/** One recorded try: where its frames start, how many there are, and when it fell, if it did. */
interface Attempt {
  at: number
  n: number
  fell: number | null
}

interface Round {
  round: number
  train: number
  eps: Attempt[]
}

interface Recording {
  parts: Part[]
  joints: Joint[]
  rounds: Round[]
  curve: [number, number][]
}

interface Files {
  info: Recording
  meshes: ArrayBuffer
  motion: Int16Array
}

interface Pose {
  place: THREE.Vector3
  turn: THREE.Quaternion
  joints: number[]
}

interface Hinge {
  link: THREE.Group
  axis: THREE.Vector3
}

type Own = <T extends { dispose(): void }>(thing: T) => T

const HZ = 50
// numbers in one recorded frame: place (3), turn (4, w first), joint angles (6)
const FRAME = 13
const ROUNDS = 600
const FULL_TRY = 10
const TONE: Record<string, number> = { Torso: 0xe6e8ec, Hip: 0xaeb4bd, Thigh: 0xe6e8ec, Calf: 0xaeb4bd, Toe: 0x33373d }
const ARROWS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }

const GRID_VERTEX = `
  varying vec2 p;
  void main() {
    p = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`

const GRID_FRAGMENT = `
  varying vec2 p;
  uniform vec2 off;
  void main() {
    vec2 q = (p + off) / .2, w = fwidth(q), l = 1. - smoothstep(vec2(0.), w * 1.5, abs(fract(q - .5) - .5));
    float a = max(l.x, l.y) * .3 * (1. - smoothstep(.1, .9, length(p)));
    gl_FragColor = vec4(vec3(1.), a);
  }`

const pose = (): Pose => ({ place: new THREE.Vector3(), turn: new THREE.Quaternion(), joints: [0, 0, 0, 0, 0, 0] })
const pad4 = (bytes: number) => bytes + (-bytes & 3)
const chartX = (round: number) => (round / ROUNDS) * 1000
const chartY = (seconds: number) => 100 - seconds * 10

async function load(signal: AbortSignal): Promise<Files> {
  const get = (name: string) => fetch(`/demos/${name}`, { signal })
  const [info, meshes, motion] = await Promise.all([
    get('rocket-play.json').then((r) => r.json() as Promise<Recording>),
    get('rocket-parts.bin').then((r) => r.arrayBuffer()),
    get('rocket-motion.bin').then((r) => r.arrayBuffer()),
  ])
  return { info, meshes, motion: new Int16Array(motion) }
}

/** A mesh shaded smooth across gentle curves and sharp across real edges. */
function creased(points: Float32Array, faces: Uint16Array) {
  const corners = faces.length
  // one normal per face, not yet scaled to length 1, so bigger faces count for more
  const flat = new Float32Array(corners)
  // the faces around each point, packed into one list with a start offset per point
  const start = new Uint32Array(points.length / 3 + 1)
  for (const point of faces) start[point + 1]++
  for (let i = 1; i < start.length; i++) start[i] += start[i - 1]
  const fill = start.slice()
  const around = new Uint32Array(corners)

  for (let face = 0; face < corners / 3; face++) {
    const a = faces[face * 3] * 3
    const b = faces[face * 3 + 1] * 3
    const c = faces[face * 3 + 2] * 3
    const ux = points[b] - points[a]
    const uy = points[b + 1] - points[a + 1]
    const uz = points[b + 2] - points[a + 2]
    const vx = points[c] - points[a]
    const vy = points[c + 1] - points[a + 1]
    const vz = points[c + 2] - points[a + 2]
    flat[face * 3] = uy * vz - uz * vy
    flat[face * 3 + 1] = uz * vx - ux * vz
    flat[face * 3 + 2] = ux * vy - uy * vx
    for (let k = 0; k < 3; k++) around[fill[faces[face * 3 + k]]++] = face
  }

  const position = new Float32Array(corners * 3)
  const normal = new Float32Array(corners * 3)
  for (let i = 0; i < corners; i++) {
    const point = faces[i]
    const face = Math.floor(i / 3) * 3
    const faceLength = Math.hypot(flat[face], flat[face + 1], flat[face + 2]) || 1
    let x = 0
    let y = 0
    let z = 0
    // a corner blends in the faces around it that lean less than about 44 degrees away from its own
    for (let k = start[point]; k < start[point + 1]; k++) {
      const near = around[k] * 3
      const nearLength = Math.hypot(flat[near], flat[near + 1], flat[near + 2]) || 1
      const dot = flat[face] * flat[near] + flat[face + 1] * flat[near + 1] + flat[face + 2] * flat[near + 2]
      if (dot > 0.72 * faceLength * nearLength) {
        x += flat[near]
        y += flat[near + 1]
        z += flat[near + 2]
      }
    }
    const length = Math.hypot(x, y, z) || 1
    normal.set([x / length, y / length, z / length], i * 3)
    position.set([points[point * 3], points[point * 3 + 1], points[point * 3 + 2]], i * 3)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  return geometry
}

/** The robot as a tree of parts, with the six hinges the recording drives. */
function build({ info, meshes }: Files, own: Own) {
  const links = new Map<string, THREE.Group>()
  const link = (name: string) => {
    const found = links.get(name)
    if (!found) throw new Error(`the robot has no part called ${name}`)
    return found
  }

  let offset = 0
  for (const part of info.parts) {
    const points = new Int16Array(meshes, offset, part.v * 3)
    offset = pad4(offset + part.v * 6)
    const faces = new Uint16Array(meshes, offset, part.f * 3)
    offset = pad4(offset + part.f * 6)
    const geometry = own(creased(Float32Array.from(points, (n) => n / 20000), faces))
    const color = TONE[part.name.split('_')[0]]
    const material = own(new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.04, side: THREE.DoubleSide }))
    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    links.set(part.name, new THREE.Group().add(mesh))
  }

  const hinges: Hinge[] = []
  for (const joint of info.joints) {
    const child = link(joint.child)
    child.position.set(...joint.at)
    link(joint.parent).add(child)
    // the moving joints are named Revolute1 to Revolute6, in the order the recording lists their angles
    if (joint.name.startsWith('Rev')) hinges[+joint.name.slice(8) - 1] = { link: child, axis: new THREE.Vector3(...joint.axis) }
  }
  return { body: link('Torso_1'), hinges }
}

/** The floor: a 20 cm grid that fades out, and a sheet that only shows the shadow. */
function floor(own: Own) {
  const offset = new THREE.Vector2()
  const lines = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { off: { value: offset } },
    vertexShader: GRID_VERTEX,
    fragmentShader: GRID_FRAGMENT,
  })
  const grid = new THREE.Mesh(own(new THREE.PlaneGeometry(9, 9)), own(lines))
  const shade = new THREE.Mesh(own(new THREE.PlaneGeometry(9, 9)), own(new THREE.ShadowMaterial({ opacity: 0.45 })))
  shade.position.z = 0.0005
  shade.receiveShadow = true
  return { grid, shade, offset }
}

/** Draws the training curve under the slider; returns a function that points the chart and the readouts at a round. */
function chart(s: Scope, root: HTMLElement, info: Recording) {
  const slider = pick<HTMLInputElement>(root, '#sl')
  const svg = pick<SVGSVGElement>(root, '#curve svg')
  const cut = pick<SVGRectElement>(svg, '#cut rect')
  const line = pick<SVGPathElement>(svg, '.ln')
  const areas = svg.querySelectorAll<SVGPathElement>('.ar')
  const marks = pick(root, '#marks')
  const dot = pick(root, '#dot')
  const roundText = pick(root, '#rd')
  const averageText = pick(root, '#av')
  const atRest = { round: roundText.textContent, average: averageText.textContent }

  const path = info.curve.map(([round, seconds]) => `${chartX(round).toFixed(1)} ${chartY(seconds).toFixed(1)}`).join('L')
  line.setAttribute('d', `M${path}`)
  areas.forEach((area) => area.setAttribute('d', `M0 100L${path}L1000 100Z`))
  marks.replaceChildren(
    ...info.rounds.map(({ round, train }) => {
      const mark = document.createElement('i')
      mark.style.left = `${(round / ROUNDS) * 100}%`
      mark.style.top = `${chartY(train)}%`
      return mark
    }),
  )

  s.onEnd(() => {
    line.removeAttribute('d')
    areas.forEach((area) => area.removeAttribute('d'))
    marks.replaceChildren()
    dot.removeAttribute('style')
    cut.setAttribute('width', String(chartX(ROUNDS)))
    slider.value = slider.defaultValue
    slider.removeAttribute('aria-valuetext')
    roundText.textContent = atRest.round
    averageText.textContent = atRest.average
  })

  return ({ round, train }: Round) => {
    slider.value = String(round)
    slider.setAttribute('aria-valuetext', `round ${round}, ${train.toFixed(1)} seconds on average`)
    dot.style.left = `${(round / ROUNDS) * 100}%`
    dot.style.top = `${chartY(train)}%`
    cut.setAttribute('width', String(chartX(round)))
    roundText.textContent = `round ${round}`
    averageText.textContent = `${train.toFixed(1)} s on average`
  }
}

/** The renderer, camera and lights; whatever is made through `own` is freed when the demo ends. */
function studio(s: Scope, canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  // a later mount reuses this canvas's context, so it is left clean and only dropped once the canvas has left the page
  s.onEnd(() => {
    renderer.resetState()
    renderer.dispose()
    if (!canvas.isConnected) renderer.forceContextLoss()
  })
  const own: Own = (thing) => {
    s.onEnd(() => thing.dispose())
    return thing
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const scene = new THREE.Scene()
  // the recording has z pointing up, three.js has y
  const world = new THREE.Group()
  world.rotation.x = -Math.PI / 2
  scene.add(world)
  const camera = new THREE.PerspectiveCamera(26, 2, 0.1, 40)
  scene.add(new THREE.HemisphereLight(0xe6edff, 0x3a332c, 1.5))
  const sun = own(new THREE.DirectionalLight(0xfff0dc, 3.2))
  sun.position.set(-1.6, 2.6, 1.5)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 4
  sun.shadow.normalBias = 0.004
  Object.assign(sun.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -0.9, near: 0.5, far: 7 })
  scene.add(sun, sun.target)
  return { renderer, scene, world, camera, sun, own }
}

function play(s: Scope, root: HTMLElement, files: Files) {
  const { motion } = files
  const { rounds } = files.info
  const canvas = pick<HTMLCanvasElement>(root, '#cs')
  const slider = pick<HTMLInputElement>(root, '#sl')
  const clock = pick(root, '#up')
  const word = pick(root, '#uw')
  const idle = { clock: clock.textContent, word: word.textContent }
  const still = reducedMotion()

  const { renderer, scene, world, camera, sun, own } = studio(s, canvas)
  const ground = floor(own)
  const robot = build(files, own)
  world.add(ground.grid, ground.shade, robot.body)

  const a = pose()
  const b = pose()
  const now = pose()
  const from = pose()
  // where this try began on the floor, and the point the camera follows
  const home = new THREE.Vector2()
  const look = new THREE.Vector2()
  let roundIndex = rounds.length - 1
  let turn = 0
  let attempt = rounds[roundIndex].eps[0]
  let time = 0
  let mode: 'try' | 'lift' = 'try'
  let lift = 0
  let yaw = -0.62
  let yawGoal = -0.62
  let width = 0
  let hold: { x: number; yaw: number } | null = null

  const read = (source: Attempt, frame: number, into: Pose) => {
    const k = source.at + clamp(frame, 0, source.n - 1) * FRAME
    into.place.set(motion[k], motion[k + 1], motion[k + 2]).multiplyScalar(1e-4)
    into.turn.set(motion[k + 4], motion[k + 5], motion[k + 6], motion[k + 3]).normalize()
    for (let n = 0; n < 6; n++) into.joints[n] = motion[k + 7 + n] / 20000
    return into
  }
  const blend = (p: Pose, q: Pose, k: number, into: Pose) => {
    into.place.lerpVectors(p.place, q.place, k)
    into.turn.slerpQuaternions(p.turn, q.turn, k)
    for (let n = 0; n < 6; n++) into.joints[n] = lerp(p.joints[n], q.joints[n], k)
  }
  const wear = (p: Pose) => {
    robot.body.position.copy(p.place)
    robot.body.quaternion.copy(p.turn)
    p.joints.forEach((angle, n) => robot.hinges[n].link.quaternion.setFromAxisAngle(robot.hinges[n].axis, angle))
  }

  // ends the current try: keeps the pose it is in, then lifts it towards the start of the next one
  const pickUp = () => {
    from.place.copy(now.place)
    from.turn.copy(now.turn)
    from.joints = [...now.joints]
    const tries = rounds[roundIndex].eps
    attempt = tries[turn % tries.length]
    read(attempt, 0, b)
    mode = 'lift'
    lift = 0
  }

  const replay = (dt: number) => {
    time += dt
    const frame = time * HZ
    const whole = Math.floor(frame)
    read(attempt, whole, a)
    read(attempt, whole + 1, b)
    blend(a, b, frame - whole, now)
    now.place.x += home.x
    now.place.y += home.y
    const end = attempt.fell ?? FULL_TRY
    const down = !!attempt.fell && time >= end
    clock.textContent = `${Math.min(time, end).toFixed(1)} s`
    clock.classList.toggle('dn', down)
    word.textContent = down ? 'then it fell' : time >= FULL_TRY ? 'all ten seconds' : 'on its feet'
    if (time > end + (attempt.fell ? 1.9 : 1.1)) {
      turn++
      pickUp()
    }
  }

  // picked up, stood straight, set down again
  const carry = (dt: number) => {
    lift = Math.min(1, lift + dt / 1.15)
    const k = smooth(lift)
    b.place.x = from.place.x
    b.place.y = from.place.y
    blend(from, b, k, now)
    now.place.z += Math.sin(k * Math.PI) * 0.09
    if (lift > 0.55) word.textContent = 'next try'
    if (lift < 1) return
    const first = read(attempt, 0, a)
    home.set(now.place.x - first.place.x, now.place.y - first.place.y)
    time = 0
    mode = 'try'
  }

  const aim = (dt: number) => {
    yaw += (yawGoal - yaw) * (1 - Math.exp(-dt * 10))
    const phone = width < 768
    const distance = phone ? 3.45 : 2.5
    const height = phone ? 0.3 : 0.27
    const x = look.x
    const z = -look.y
    camera.position.set(x + Math.sin(yaw) * distance, height + distance * 0.2, z + Math.cos(yaw) * distance)
    camera.lookAt(x, height, z)
    sun.target.position.set(x, 0.2, z)
    sun.position.set(x - 1.6, 2.8, z + 1.5)
    ground.grid.position.set(look.x, look.y, 0)
    ground.shade.position.x = look.x
    ground.shade.position.y = look.y
    ground.offset.set(look.x, look.y)
  }

  const step = (dt: number) => {
    if (mode === 'try') replay(dt)
    else carry(dt)
    wear(now)
    const ease = 1 - Math.exp(-dt * 5)
    look.x += (now.place.x - look.x) * ease
    look.y += (now.place.y - look.y) * ease
    aim(dt)
  }

  const draw = () => renderer.render(scene, camera)

  const size = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w) return
    width = w
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // the view is shifted so the robot stands to the right of the title
    const phone = w < 768
    const wrap = Math.min(1100, w) - 48
    camera.setViewOffset(w, h, phone ? -w * 0.12 : -wrap * 0.215, phone ? h * 0.02 : h * 0.115, w, h)
    camera.updateProjectionMatrix()
    aim(1)
    draw()
  }

  const wake = loop(s, root, (dt) => {
    step(dt)
    draw()
    // with reduced motion a try freezes just after it starts, once the view has stopped turning
    return !(still && mode === 'try' && time > 0.6 && !hold && Math.abs(yawGoal - yaw) < 0.002)
  })

  const point = chart(s, root, files.info)
  const show = (index: number) => {
    const next = clamp(index, 0, rounds.length - 1)
    const same = next === roundIndex
    roundIndex = next
    point(rounds[next])
    if (same) return
    turn = 0
    pickUp()
    wake()
  }

  // the slider snaps to the rounds that were recorded
  s.on(slider, 'input', () => {
    const value = +slider.value
    let nearest = 0
    rounds.forEach((r, i) => {
      if (Math.abs(r.round - value) < Math.abs(rounds[nearest].round - value)) nearest = i
    })
    show(nearest)
  })
  s.on(slider, 'keydown', (e) => {
    const by = ARROWS[e.key]
    if (!by) return
    e.preventDefault()
    show(roundIndex + by)
  })

  const letGo = () => {
    hold = null
    canvas.classList.remove('held')
  }
  s.on(canvas, 'pointerdown', (e) => {
    hold = { x: e.clientX, yaw: yawGoal }
    canvas.setPointerCapture(e.pointerId)
    canvas.classList.add('held')
  })
  s.on(canvas, 'pointermove', (e) => {
    if (!hold) return
    yawGoal = hold.yaw - (e.clientX - hold.x) * 0.008
    wake()
  })
  s.on(canvas, 'pointerup', letGo)
  s.on(canvas, 'pointercancel', letGo)

  s.onEnd(() => {
    letGo()
    clock.textContent = idle.clock
    clock.classList.remove('dn')
    word.textContent = idle.word
  })

  point(rounds[roundIndex])
  step(0.001)
  size()
  const watch = new ResizeObserver(() => {
    size()
    wake()
  })
  watch.observe(canvas)
  s.onEnd(() => watch.disconnect())
}

export function mount(root: HTMLElement): () => void {
  const s = scope()
  const abort = new AbortController()
  s.onEnd(() => abort.abort())
  load(abort.signal)
    .then((files) => {
      if (s.alive) play(s, root, files)
    })
    .catch((error) => {
      if (s.alive) console.error('the rocket demo failed to start', error)
    })
  return s.end
}
