/** How long a drawing holds still before its picture takes over, in ms. */
export const SETTLE = 600

/**
 * An ordinary picture of a WebGL canvas, shown whenever nothing in it moves.
 *
 * A canvas loses its drawing when it is resized or the GPU resets, and has to
 * be drawn again before anything shows. The picture is a plain 2D canvas kept
 * in memory (`willReadFrequently`), painted with the page like any image, so
 * the page can scroll and the toolbar can shrink with nothing to redraw.
 */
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
    /** The live drawing is up. */
    hide() {
      source.style.opacity = '1'
      el.style.visibility = 'hidden'
    },
    remove() {
      el.remove()
    },
  }
}
