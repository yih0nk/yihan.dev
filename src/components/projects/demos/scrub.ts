import { pick, scope } from './kit'

const red = (s: string) => `<span class="r">${s}</span>`
const green = (s: string) => `<span class="g">${s}</span>`
const kept = (s: string) => `<span class="k">${s}</span>`

// each line of the email: as written, then as the model leaves it
const LINES: [string, string][] = [
  [
    `From:    ${red('Aoife Brennan')} &lt;${red('aoife.b@mail.ie')}&gt;`,
    `From:    ${green('[PERSON_1]')} &lt;${green('[EMAIL_1]')}&gt;`,
  ],
  ['Subject: Unpaid invoice', 'Subject: Unpaid invoice'],
  ['', ''],
  [`${red('The only farrier in a village of 400')} says`, `${green('Someone')} says`],
  ['the county council still owes €1,850.', `the ${kept('county council')} still owes ${kept('€1,850')}.`],
  [`Call ${red('087 555 0192')} before Friday.`, `Call ${green('[PHONE_1]')} before ${kept('Friday')}.`],
]

export function mount(root: HTMLElement): () => void {
  const s = scope()
  const doc = pick(root, '#doc')
  const pre = pick(doc, 'pre')
  const scan = pick(root, '.scan')
  const rows = LINES.map(() => document.createElement('div'))
  let shown = -1
  let y = 0
  let dragging = false

  const paint = (n: number) => {
    shown = n
    rows.forEach((row, i) => {
      const html = LINES[i][i < n ? 1 : 0] || '&nbsp;'
      if (row.dataset.h !== html) {
        row.innerHTML = html
        row.dataset.h = html
      }
    })
  }

  // moves the line to y (measured from the top of the email) and scrubs every row above it
  const set = (to: number) => {
    const top0 = doc.getBoundingClientRect().top
    const boxes = rows.map((row) => row.getBoundingClientRect())
    const top = boxes[0].top - top0 - 8
    const end = pre.getBoundingClientRect().bottom - top0 - 3
    y = Math.max(top, Math.min(end, to))
    scan.style.top = `${y}px`
    scan.setAttribute('aria-valuenow', String(Math.round(((y - top) / (end - top)) * 100)))
    const n = boxes.filter((b) => (b.top + b.bottom) / 2 - top0 < y).length
    if (n !== shown) paint(n)
  }
  const at = (e: PointerEvent) => set(e.clientY - doc.getBoundingClientRect().top)
  const rest = () => set(rows[3].getBoundingClientRect().top - doc.getBoundingClientRect().top - 3)

  pre.replaceChildren(...rows)
  paint(0)
  s.onEnd(() => pre.replaceChildren())

  s.on(scan, 'pointerdown', (e) => {
    dragging = true
    scan.setPointerCapture(e.pointerId)
  })
  s.on(doc, 'pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return
    dragging = true
    doc.setPointerCapture(e.pointerId)
    at(e)
  })
  s.on(window, 'pointermove', (e) => {
    if (dragging) at(e)
  })
  s.on(window, 'pointerup', () => {
    dragging = false
  })
  s.on(window, 'pointercancel', () => {
    dragging = false
  })
  s.on(scan, 'keydown', (e) => {
    const step = e.key === 'ArrowDown' ? 20 : e.key === 'ArrowUp' ? -20 : 0
    if (!step) return
    e.preventDefault()
    set(y + step)
  })

  // the rows only have their final height once the mono face has loaded
  document.fonts.ready.then(() => {
    if (!s.alive) return
    rest()
    s.on(window, 'resize', rest)
  })
  return s.end
}
