/**
 * Whether the page is being scrolled right now (or was, a beat ago).
 *
 * The canvases that draw on their own (the machine's desktop, the lamp over
 * the name) hold their redraws while this is true and catch up after. A
 * scroll is the one moment the browser needs the main thread to itself, and
 * a ghost cursor or a lamp sweep pausing for it is not something anyone sees.
 *
 * One passive listener for the whole page, bound on first use.
 */
const SETTLE_MS = 150

let last = -Infinity
let bound = false

export function pageScrolling(now = performance.now()): boolean {
  if (!bound && typeof window !== 'undefined') {
    bound = true
    window.addEventListener(
      'scroll',
      () => {
        last = performance.now()
      },
      { passive: true },
    )
  }
  return now - last < SETTLE_MS
}

/** When the page last moved. */
export const lastScrollAt = () => last
