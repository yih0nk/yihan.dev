import type { CSSProperties } from 'react'

import { COLORS, FONTS } from '@/styles/tokens'

export const NAME = 'yihan hong'
export const TAGLINE = 'engineer, and a few other things.'
/** the about window's note: lowercase, and only glyphs the one-bit font has (no em dashes) */
export const ABOUT_GREETING = 'hey! you found me :)'
export const ABOUT_NOTE = [
  "i'm yihan, a cs + computer engineering student at usc.",
  "i like building tech that actually makes a difference. these days i'm mostly into post-training and applied ai.",
  "outside of code, i have a real soft spot for art. i perform music (fun fact: i've played piano at carnegie hall three times!), draw and oil paint, and take some photos. i also hit the gym, inconsistently.",
  'i love learning, fall into rabbit holes way too easily, and could probably talk about league of legends for hours (lol).',
  'poke around, leave a note in the guest book, or just say hi!',
] as const
/** "about this desktop…": what the machine is, then what to try on it. */
export const MACHINE_BLURB = 'a one-bit computer, drawn pixel by pixel inside a 3d mac. built from scratch by yihan.'
export const MACHINE_TRIES = [
  'drag the disk next to the mac into its slot',
  'print a window  (file > print)',
  'drag an icon to the trash',
  'leave it alone for a minute',
  'restart it  (special > restart)',
] as const
/** The few other things, the same list the nav comment and /play use. */
export const THINGS = ['engineer', 'pianist', 'saxophonist', 'painter', 'photographer', 'badminton'] as const

export const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.replace(/./g, (c) => c + c) : h
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export const META: CSSProperties = {
  fontFamily: FONTS.mono,
  color: COLORS.muted,
  letterSpacing: '0.2em',
  textTransform: 'uppercase',
  fontSize: 12,
  lineHeight: 1,
}

/** next/font hashes the family name: asked for it by name, a canvas silently draws the fallback */
export function resolveFace(kind: 'display' | 'mono' | 'body'): string {
  const fallback = FONTS[kind]
  if (typeof document === 'undefined') return fallback
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--font-${kind}-face`).trim()
  return v ? `${v}, ${fallback}` : fallback
}

/** Resolve a face and make sure its glyphs are in memory before a canvas rasterises them. */
export async function loadFace(kind: 'display' | 'mono' | 'body', weight = '400'): Promise<string> {
  const face = resolveFace(kind)
  try {
    await document.fonts.load(`${weight} 64px ${face}`, NAME)
    await document.fonts.ready
  } catch {
    /* draw with whatever is there */
  }
  return face
}

/** Minimal WebGL plumbing: compile, link, fullscreen triangle. */
export function makeProgram(gl: WebGLRenderingContext, vs: string, fs: string): WebGLProgram | null {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s))
      return null
    }
    return s
  }
  const v = sh(gl.VERTEX_SHADER, vs)
  const f = sh(gl.FRAGMENT_SHADER, fs)
  if (!v || !f) return null
  const p = gl.createProgram()
  if (!p) return null
  gl.attachShader(p, v)
  gl.attachShader(p, f)
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(p))
    return null
  }
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(p, 'a_pos')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  return p
}

export const FULLSCREEN_VS = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`

export function uploadCanvas(gl: WebGLRenderingContext, tex: WebGLTexture, src: HTMLCanvasElement) {
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
}

/** false without WebGL2: the name is then set in type and there is no machine */
export function canRunWebGL2(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}
