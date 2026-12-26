// ms after the last scroll event during which the page still counts as scrolling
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

export const lastScrollAt = () => last

/** px the pointer must move after a scroll before the hero wakes */
export const HAND_TRAVEL = 24

/** scrolled off the top: the hero rests there, or each pause between flicks redraws it */
export function pastTop(): boolean {
  return window.scrollY > 40
}
