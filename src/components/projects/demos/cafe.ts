import { pick, reducedMotion, scope } from './kit'

// a pretend cafe: sales take ingredients out by recipe, and crossing the line sends an order
interface Jar {
  name: string
  unit: string
  full: number
  start: number
  reorderBelow: number
  order: string
}
const JARS: Record<string, Jar> = {
  milk: { name: 'whole milk', unit: 'oz', full: 256, start: 158, reorderBelow: 70, order: '2 gal' },
  oat: { name: 'oat milk', unit: 'oz', full: 192, start: 122, reorderBelow: 56, order: '6 cartons' },
  beans: { name: 'espresso', unit: 'g', full: 1000, start: 460, reorderBelow: 260, order: '1 kg' },
  matcha: { name: 'matcha', unit: 'g', full: 120, start: 58, reorderBelow: 30, order: '100 g tin' },
}
const DRINKS: Record<string, { name: string; uses: Record<string, number> }> = {
  latte: { name: 'latte', uses: { milk: 8, beans: 18 } },
  iced: { name: 'iced matcha', uses: { oat: 7, matcha: 4 } },
  cortado: { name: 'cortado', uses: { milk: 4, beans: 18 } },
  oatlatte: { name: 'oat latte', uses: { oat: 8, beans: 18 } },
}
// what was already rung up before the visitor arrived
const EARLIER = ['latte', 'cortado', 'oatlatte', 'latte', 'iced', 'cortado', 'latte', 'iced', 'oatlatte']

export function mount(root: HTMLElement): () => void {
  const s = scope()
  const log = pick(root, '#log')
  const tally = pick(root, '#sold')
  const rush = pick<HTMLButtonElement>(root, '#rush')
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-drink]')]
  const jars = Object.fromEntries(Object.keys(JARS).map((key) => [key, pick(root, `#j-${key}`)]))
  const have = Object.fromEntries(Object.entries(JARS).map(([key, jar]) => [key, jar.start]))
  const coming: Record<string, boolean> = {}
  let sold = 0
  let sent = 0
  let minutes = 8 * 60 + 12

  const hour = () => `${((Math.floor(minutes / 60) + 11) % 12) + 1}:${String(minutes % 60).padStart(2, '0')}`
  const used = (drink: string) =>
    Object.entries(DRINKS[drink].uses)
      .map(([key, amount]) => `${amount} ${JARS[key].unit} ${JARS[key].name}`)
      .join(' + ')
  const draw = (key: string) => {
    const jar = JARS[key]
    jars[key].style.setProperty('--h', `${(have[key] / jar.full) * 100}%`)
    pick(jars[key], 'b').textContent = `${Math.round(have[key])} ${jar.unit}`
    jars[key].classList.toggle('low', have[key] < jar.reorderBelow)
  }
  const line = (title: string, detail: string, className = '') => {
    const row = document.createElement('p')
    row.className = className
    const parts = [
      ['time', hour()],
      ['b', title],
      ['span', detail],
    ].map(([tag, text]) => Object.assign(document.createElement(tag), { textContent: text }))
    row.append(...parts)
    log.prepend(row)
    while (log.children.length > 14) log.lastChild?.remove()
    return { row, detail: parts[2] }
  }
  const count = () => {
    tally.textContent = `${sold} sold, ${sent} ${sent === 1 ? 'order' : 'orders'} sent`
  }

  const reorder = (key: string) => {
    const jar = JARS[key]
    coming[key] = true
    s.after(500, () => {
      sent++
      count()
      const { row, detail } = line(`${jar.name} is low`, `Trove orders ${jar.order}`, 'order')
      s.after(2600, () => {
        have[key] = jar.full * 0.94
        coming[key] = false
        draw(key)
        row.classList.add('in')
        detail.textContent = `${jar.order} delivered`
      })
    })
  }
  const sell = (drink: string) => {
    const { name, uses } = DRINKS[drink]
    if (Object.entries(uses).some(([key, amount]) => have[key] < amount)) return
    sold++
    minutes += 1 + Math.floor(Math.random() * 3)
    for (const [key, amount] of Object.entries(uses)) {
      have[key] -= amount
      draw(key)
    }
    line(name, used(drink))
    count()
    for (const key of Object.keys(uses)) if (have[key] < JARS[key].reorderBelow && !coming[key]) reorder(key)
  }
  const press = (button: HTMLButtonElement) => {
    // restart the button's bump animation
    button.classList.remove('hit')
    void button.offsetWidth
    button.classList.add('hit')
    sell(button.dataset.drink ?? '')
  }

  for (const button of buttons) s.on(button, 'click', () => press(button))
  s.on(rush, 'click', () => {
    if (rush.disabled) return
    let left = 26
    rush.disabled = true
    const stop = s.every(reducedMotion() ? 60 : 190, () => {
      press(buttons[Math.floor(Math.random() * buttons.length)])
      if (--left) return
      stop()
      rush.disabled = false
    })
  })

  for (const drink of EARLIER) {
    sold++
    minutes += 3
    line(DRINKS[drink].name, used(drink))
  }
  Object.keys(JARS).forEach(draw)
  count()

  s.onEnd(() => {
    log.replaceChildren()
    tally.textContent = ''
    rush.disabled = false
    for (const button of buttons) button.classList.remove('hit')
    for (const jar of Object.values(jars)) {
      jar.style.removeProperty('--h')
      jar.classList.remove('low')
      pick(jar, 'b').textContent = ''
    }
  })
  return s.end
}
