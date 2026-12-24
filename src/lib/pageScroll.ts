/**
 * Whether the page is being scrolled right now (or was, a beat ago).
 *
 * The hero's canvases turn into pictures of themselves while this is true: a
 * scroll is the one moment the browser needs the main thread to itself.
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

/** After a scroll the hero stays as it was left until the hand has really moved this far, in px. */
export const HAND_TRAVEL = 24

/** Scrolled off the top: the hero rests, or it redraws in every pause between two flicks and the next one lands on a busy GPU. */
export function pastTop(): boolean {
  return window.scrollY > 40
}
