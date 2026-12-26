import { clamp, face, fit, lerp, loop, pick, reducedMotion, scope, smooth } from './kit'

// seconds each aligner took on the 50,000-sequence dataset
const FAST = 72.1
const SLOW = 2517.5
const COLOURS: Record<string, string> = { A: '#5aa469', C: '#4f86d6', G: '#d9604c', U: '#a06bd0' }
// which sequence joins the alignment when
const ORDER = [6, 1, 11, 3, 8, 13, 0, 5, 10, 2, 7, 12, 4, 9]
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

interface Lane {
  total: number
  ctx: CanvasRenderingContext2D
  // set once the canvas has a size: the grid, and one pre-drawn tile per letter, loose and placed
  grid?: { cols: number; cw: number; ch: number; w: number; h: number; tiles: Record<string, HTMLCanvasElement> }
}

export function mount(root: HTMLElement): () => void {
  const s = scope()
  const slider = pick<HTMLInputElement>(root, '#tl')
  const button = pick(root, '#go')
  const same = pick(root, '#same')
  const readouts = [
    { time: pick(root, '#ta'), state: pick(root, '#sa'), total: FAST, final: '1:12' },
    { time: pick(root, '#tb'), state: pick(root, '#sb'), total: SLOW, final: '41:57' },
  ]
  let t = reducedMotion() ? FAST : 0
  let playing = !reducedMotion()
  let hold = 0
  let run = 0

  s.onEnd(() => {
    for (const { time, state } of readouts) {
      time.textContent = ''
      state.textContent = ''
      state.classList.remove('ok')
    }
    same.textContent = ''
    button.textContent = 'play'
    slider.value = '0'
    slider.style.removeProperty('--p')
  })

  const start = (rows: string[]) => {
    const count = rows.length

    const tile = (letter: string, placed: boolean, cw: number, ch: number, ratio: number) => {
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(cw * ratio)
      canvas.height = Math.ceil(ch * ratio)
      const ctx = canvas.getContext('2d')
      if (!ctx) return canvas
      ctx.scale(ratio, ratio)
      ctx.fillStyle = placed ? COLOURS[letter] : '#24282e'
      ctx.beginPath()
      ctx.roundRect(0.5, 0.5, cw - 1, ch - 1, 1.5)
      ctx.fill()
      ctx.fillStyle = placed ? 'rgba(5,7,10,.72)' : '#737a85'
      ctx.font = `500 ${Math.min(11, cw * 1.12)}px ${face('mono')}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(letter, cw / 2, ch / 2 + 0.8)
      return canvas
    }

    const draw = (lane: Lane) => {
      if (!lane.grid) return
      const { ctx } = lane
      const { cols, cw, ch, w, h, tiles } = lane.grid
      const done = clamp(t / lane.total)
      ctx.clearRect(0, 0, w, h)
      for (let row = 0; row < count; row++) {
        // each sequence slides from packed-left to its aligned columns when its turn comes
        const placed = smooth((done * (count + 2.4) - ORDER[row] - 0.5) / 2.8)
        let packed = 0
        for (let col = 0; col < cols; col++) {
          const letter = rows[row][col]
          if (letter === '-') continue
          const x = lerp(packed++, col, placed) * cw
          const y = row * ch
          if (placed < 1) {
            ctx.globalAlpha = 1
            ctx.drawImage(tiles[`${letter}0`], x, y, cw, ch)
          }
          if (placed > 0) {
            ctx.globalAlpha = placed
            ctx.drawImage(tiles[`${letter}1`], x, y, cw, ch)
          }
        }
      }
      ctx.globalAlpha = 1
    }

    const lanes = [
      { id: '#ca', total: FAST },
      { id: '#cb', total: SLOW },
    ].map(({ id, total }) => {
      const lane: Lane = {
        total,
        ctx: fit(s, pick<HTMLCanvasElement>(root, id), (w, h, ratio) => {
          const cols = Math.min(rows[0].length, Math.floor(w / 8.4))
          const cw = w / cols
          const ch = h / count
          const tiles: Record<string, HTMLCanvasElement> = {}
          for (const letter of Object.keys(COLOURS)) {
            tiles[`${letter}0`] = tile(letter, false, cw, ch, ratio)
            tiles[`${letter}1`] = tile(letter, true, cw, ch, ratio)
          }
          lane.grid = { cols, cw, ch, w, h, tiles }
          draw(lane)
        }),
      }
      return lane
    })

    const show = () => {
      lanes.forEach(draw)
      for (const { time, state, total, final } of readouts) {
        const done = t >= total
        time.textContent = done ? final : clock(t)
        state.textContent = done ? 'done' : 'running'
        state.classList.toggle('ok', done)
      }
      const fastDone = t >= FAST
      const slowDone = t >= SLOW
      same.textContent = slowDone ? 'same output, byte for byte' : fastDone ? 'fast-mafft is done. MAFFT is still going.' : '14 of the 50,000 sequences'
      slider.value = String(t)
      slider.style.setProperty('--p', `${(t / SLOW) * 100}%`)
      button.textContent = playing ? 'pause' : slowDone ? 'run it again' : 'play'
    }

    const wake = loop(s, root, (dt) => {
      if (!playing) return false
      if (t < FAST) {
        // real speed would take 42 minutes: run 20x until fast-mafft finishes, pause, then speed up
        t = Math.min(FAST, t + dt * 20)
        hold = 0
        run = 0
      } else if (hold < 0.9) hold += dt
      else {
        run += dt
        t = Math.min(SLOW, t + dt * (20 + run * 170))
        if (t >= SLOW) playing = false
      }
      show()
      return playing
    })

    s.on(slider, 'input', () => {
      playing = false
      t = +slider.value
      show()
    })
    s.on(button, 'click', () => {
      if (playing) playing = false
      else {
        if (t >= SLOW) t = 0
        hold = 1
        run = 0
        playing = true
      }
      show()
      wake()
    })
    document.fonts.ready.then(() => {
      if (s.alive) show()
    })
  }

  fetch('/demos/align.json')
    .then((response) => response.json())
    .then((rows: string[]) => {
      if (s.alive) start(rows)
    })
    .catch((error) => console.error('could not load the alignment', error))
  return s.end
}
