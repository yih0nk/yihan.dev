import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { LDrawLoader } from 'three/addons/loaders/LDrawLoader.js'
import { LDrawConditionalLineMaterial } from 'three/addons/materials/LDrawConditionalLineMaterial.js'

import { clamp, loop, pick, reducedMotion, scope } from './kit'

// the bricks that go on in one building step
interface Part {
  group: THREE.Group
  step: number
  restY: number
}

// a loaded set, tidied and standing on the floor
interface Kit {
  model: THREE.Group
  parts: Part[]
  steps: number
  radius: number
  height: number
}

// a part on its way down into place
interface Drop {
  part: Part
  progress: number
}

type Drawn = THREE.Mesh | THREE.LineSegments

const STEP_SECONDS = 0.17
const DROP_HEIGHT = 90
const DROP_SPEED = 3.4
const EDGE_OPACITY = 0.42

const isConditionalLine = (o: THREE.Object3D) => 'isConditionalLine' in o && o.isConditionalLine === true
const isDrawn = (o: THREE.Object3D): o is Drawn => o instanceof THREE.Mesh || o instanceof THREE.LineSegments
const materialsOf = (o: Drawn) => (Array.isArray(o.material) ? o.material : [o.material])

// takes inline styles off again, and the style attribute with them once it is empty
function unstyle(el: HTMLElement, ...properties: string[]) {
  for (const property of properties) el.style.removeProperty(property)
  if (!el.getAttribute('style')) el.removeAttribute('style')
}

function scrap(object: THREE.Object3D) {
  object.traverse((o) => {
    if (!isDrawn(o)) return
    o.geometry.dispose()
    for (const material of materialsOf(o)) material.dispose()
  })
}

function prepare(model: THREE.Group): Kit {
  const silhouettes: THREE.Object3D[] = []
  const parts: Part[] = []
  // LDraw's y axis points down
  model.rotation.x = Math.PI
  model.traverse((o) => {
    if (isConditionalLine(o)) {
      silhouettes.push(o)
    } else if (o instanceof THREE.LineSegments) {
      for (const material of materialsOf(o)) {
        material.transparent = true
        material.opacity = EDGE_OPACITY
      }
    } else if (o instanceof THREE.Mesh) {
      o.castShadow = true
      o.receiveShadow = true
    } else if (o instanceof THREE.Group && o !== model) {
      const step: unknown = o.userData.buildingStep
      if (typeof step === 'number') parts.push({ group: o, step: step + 1, restY: o.position.y })
    }
  })
  for (const line of silhouettes) {
    line.removeFromParent()
    scrap(line)
  }

  model.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(model)
  const centre = box.getCenter(new THREE.Vector3())
  const radius = box.getSize(new THREE.Vector3()).length() / 2
  model.position.set(-centre.x, -box.min.y, -centre.z)
  const steps: unknown = model.userData.numBuildingSteps
  return { model, parts, steps: typeof steps === 'number' ? steps : 1, radius, height: box.max.y - box.min.y }
}

export function mount(root: HTMLElement): () => void {
  const s = scope()
  const canvas = pick<HTMLCanvasElement>(root, '#cs')
  const range = pick<HTMLInputElement>(root, '#sl')
  const readout = pick(root, '#dy')
  const buildButton = pick<HTMLButtonElement>(root, '#bd')
  const setButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-set]')]
  const still = reducedMotion()
  const before = { readout: readout.textContent, build: buildButton.textContent, max: range.max, value: range.value }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 2, 1, 12000)
  const hold = new THREE.Group()
  const sun = new THREE.DirectionalLight(0xfff4e2, 3.1)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.ShadowMaterial({ opacity: 0.38 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(hold, new THREE.HemisphereLight(0xe9f1ff, 0x39404a, 1.7), sun, sun.target, floor)

  const controls = new OrbitControls(camera, canvas)
  controls.cursorStyle = 'grab'
  controls.enableZoom = false
  controls.enablePan = false
  controls.enableDamping = true
  controls.dampingFactor = 0.07
  controls.maxPolarAngle = 1.5
  controls.minPolarAngle = 0.35
  controls.autoRotate = !still
  controls.autoRotateSpeed = 0.7
  // sideways drags turn the set, up and down still scrolls the page
  canvas.style.touchAction = 'pan-y'

  const loader = new LDrawLoader()
  loader.setConditionalLineMaterial(LDrawConditionalLineMaterial)
  loader.smoothNormals = true

  const kits = new Map<string, Kit>()
  let kit: Kit | null = null
  let shown = 0
  let drops: Drop[] = []
  let opening = 0
  let building = false
  let sinceStep = 0
  let dirty = 2

  // sizes the picture to the canvas; on a wide screen the set sits right of centre, clear of the title
  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w) return
    const narrow = w < 768
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.setViewOffset(w, h, narrow ? 0 : -w * 0.13, narrow ? h * 0.03 : h * 0.06, w, h)
    camera.updateProjectionMatrix()
    dirty = 2
  }

  // stands the camera far enough back to take in the whole set
  const aim = ({ radius, height }: Kit) => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const room = w < 768 ? 1.55 * Math.max(1, (h / w) * 0.62) : 0.9 * Math.max(1, height / radius / 0.84)
    const distance = (radius / Math.sin((15 * Math.PI) / 180)) * room
    controls.target.set(0, height * 0.45, 0)
    camera.position.set(-distance * 0.62, height * 0.45 + distance * 0.36, distance * 0.7)
    camera.near = distance / 50
    camera.far = distance * 6
    resize()
    controls.update()
  }

  const setStep = (to: number, fall = false) => {
    if (!kit) return
    const { parts, steps } = kit
    const n = clamp(Math.round(to), 1, steps)
    for (const part of parts) {
      const on = part.step <= n
      if (on && !part.group.visible && fall && part.step > shown) drops.push({ part, progress: 0 })
      part.group.visible = on
      if (!on) part.group.position.y = part.restY
    }
    shown = n
    range.value = String(n)
    range.style.setProperty('--p', `${steps > 1 ? ((n - 1) / (steps - 1)) * 100 : 100}%`)
    readout.textContent = `step ${n} of ${steps}`
    buildButton.textContent = building ? 'pause' : n >= steps ? 'build it again' : 'build it'
    dirty = 2
    wake()
  }

  const show = (next: Kit) => {
    const r = next.radius
    hold.clear()
    hold.add(next.model)
    for (const part of next.parts) {
      part.group.visible = true
      part.group.position.y = part.restY
    }
    drops = []
    kit = next

    floor.scale.setScalar(r * 6)
    sun.position.set(-r * 1.4, r * 3.2, r * 1.8)
    const shade = sun.shadow.camera
    shade.left = shade.bottom = -r * 1.7
    shade.right = shade.top = r * 1.7
    shade.near = 1
    shade.far = r * 8
    shade.updateProjectionMatrix()

    range.max = String(next.steps)
    shown = next.steps
    aim(next)
    setStep(next.steps)
  }

  const open = async (button: HTMLButtonElement) => {
    const file = button.dataset.set
    if (!file) return
    const mine = ++opening
    for (const other of setButtons) other.setAttribute('aria-pressed', String(other === button))
    readout.textContent = 'opening the box…'
    building = false

    let next = kits.get(file)
    if (!next) {
      let model: THREE.Group
      try {
        model = await loader.loadAsync(`/demos/ldraw/${file}.mpd`)
      } catch (error) {
        if (s.alive) console.error('lego set failed to load', error)
        return
      }
      if (!s.alive) return
      // a set picked twice while it loads arrives twice; the first copy is the one kept
      next = kits.get(file) ?? prepare(model)
      kits.set(file, next)
    }
    if (mine === opening) show(next)
  }

  const frame = (dt: number) => {
    if (kit && building) {
      sinceStep += dt
      if (sinceStep > STEP_SECONDS) {
        sinceStep = 0
        if (shown >= kit.steps) {
          building = false
          setStep(shown)
        } else {
          setStep(shown + 1, true)
        }
      }
    }
    drops = drops.filter((drop) => {
      drop.progress = Math.min(1, drop.progress + dt * DROP_SPEED)
      drop.part.group.position.y = drop.part.restY - DROP_HEIGHT * (1 - drop.progress) ** 3
      return drop.progress < 1
    })
    const moved = controls.update()
    renderer.render(scene, camera)
    if (drops.length || building || moved || controls.autoRotate) dirty = 2
    return dirty-- > 0
  }
  const wake = loop(s, root, frame)

  const watch = new ResizeObserver(() => {
    resize()
    renderer.render(scene, camera)
    wake()
  })
  watch.observe(canvas)

  controls.addEventListener('start', () => {
    controls.autoRotate = false
    canvas.classList.add('held')
    wake()
  })
  controls.addEventListener('end', () => canvas.classList.remove('held'))
  controls.addEventListener('change', wake)

  s.on(range, 'input', () => {
    building = false
    setStep(+range.value, true)
  })
  s.on(buildButton, 'click', () => {
    if (!kit) return
    if (building) {
      building = false
    } else {
      if (shown >= kit.steps) setStep(1)
      building = true
      controls.autoRotate = !still
    }
    setStep(shown)
  })
  for (const button of setButtons) {
    s.on(button, 'click', () => {
      open(button)
    })
  }

  s.onEnd(() => {
    watch.disconnect()
    controls.dispose()
    // materials go first: the renderer frees a material's shaders only while it still knows the material
    for (const { model } of kits.values()) scrap(model)
    scrap(floor)
    sun.dispose()
    renderer.resetState()
    renderer.dispose()
    // a canvas that has left the page gives its WebGL context back; one that stays keeps it for the next mount
    if (!canvas.isConnected) renderer.forceContextLoss()

    canvas.classList.remove('held')
    unstyle(canvas, 'touch-action', 'cursor')
    for (const name of ['width', 'height', 'data-engine']) canvas.removeAttribute(name)
    for (const button of setButtons) button.removeAttribute('aria-pressed')
    readout.textContent = before.readout
    buildButton.textContent = before.build
    range.max = before.max
    range.value = before.value
    unstyle(range, '--p')
  })

  if (setButtons.length) open(setButtons[0])
  return s.end
}
