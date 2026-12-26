/** How long a drawing holds still before its picture takes over, in ms. */
export const SETTLE = 600

/** a 2D picture of a WebGL canvas for when nothing moves: it survives resizes and GPU resets */
export function makeStill(source: HTMLCanvasElement) {
  const el = document.createElement('canvas')
  el.setAttribute('aria-hidden', 'true')
  el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;visibility:hidden'
  source.after(el)
  const ctx = el.getContext('2d', { willReadFrequently: true })
  return {
    /** Copy what `source` shows. Only valid in the same task as its draw. */
    take() {
      if (!ctx) return
      if (el.width !== source.width || el.height !== source.height) {
        el.width = source.width
        el.height = source.height
      } else ctx.clearRect(0, 0, el.width, el.height)
      ctx.drawImage(source, 0, 0)
    },
    /** The picture is up. The canvas keeps its place, so it still takes the pointer. */
    show() {
      el.style.visibility = 'visible'
      source.style.transition = 'none'
      source.style.opacity = '0'
    },
    hide() {
      source.style.opacity = '1'
      el.style.visibility = 'hidden'
    },
    remove() {
      el.remove()
    },
  }
}
