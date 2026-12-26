import { pick, reducedMotion, scope } from './kit'

const COMMAND = 'npx wrapped-cc'

export function mount(root: HTMLElement): () => void {
  const s = scope()
  const still = reducedMotion()
  const typed = pick(root, '#type')
  const go = pick(root, '#go')
  const term = pick(root, '#term')
  const out = pick(root, '#out')
  const hint = pick(root, '#hint')
  const hintAtRest = hint.textContent
  let shown = still ? COMMAND.length : 0
  // true once the visitor started it themselves, so the story may take the keyboard
  let asked = false

  const run = () => {
    if (term.classList.contains('on')) return
    go.hidden = true
    out.textContent = 'reading a made-up year…'
    s.after(still ? 0 : 700, () => {
      const frame = document.createElement('iframe')
      frame.src = '/demos/wrapped/page.html'
      frame.title = 'Claude Code Wrapped, with made-up numbers'
      frame.onload = () => {
        if (asked) frame.focus()
      }
      term.append(frame)
      term.classList.add('on')
      hint.textContent = 'click it for the next card, or let it play'
    })
  }
  const type = () => {
    typed.textContent = COMMAND.slice(0, shown)
    if (shown++ < COMMAND.length) return s.after(55 + Math.random() * 60, type)
    go.hidden = false
    if (!still) s.after(1100, run)
  }

  s.after(still ? 0 : 500, type)
  s.on(go, 'click', () => {
    asked = true
    run()
  })
  s.on(term, 'click', () => {
    if (!go.hidden) run()
  })
  s.on(window, 'keydown', (e) => {
    if (e.key === 'Enter' && !go.hidden && document.activeElement === document.body) run()
  })

  s.onEnd(() => {
    term.querySelector('iframe')?.remove()
    term.classList.remove('on')
    typed.textContent = ''
    out.textContent = ''
    go.hidden = true
    hint.textContent = hintAtRest
  })
  return s.end
}
