export const FONTS = {
  display: '"Instrument Serif", Georgia, serif',
  body: '"General Sans", ui-sans-serif, system-ui, -apple-system, sans-serif',
  mono: '"Source Code Pro", ui-monospace, SFMono-Regular, Menlo, monospace',
} as const

/** literal hex, only for canvas, SVG data: URIs and Satori, which cannot resolve CSS variables */
export const COLORS_LIGHT = {
  bg: '#ffffff',
  surface: '#f4f5f7',
  ink: '#14161a',
  inkSoft: '#3a3d44',
  /** 5.27:1 on bg, above the 4.5:1 WCAG AA asks of normal-size text */
  muted: '#5c626d',
  hairline: 'rgba(20,22,26,0.10)',
  accent: '#2f6bff',
} as const

export const COLORS_DARK = {
  bg: '#111315',
  surface: '#191b1e',
  ink: '#e9eaec',
  inkSoft: '#c2c5ca',
  muted: '#8b9098',
  hairline: 'rgba(233,234,236,0.12)',
  accent: '#6b93ff',
} as const

/** what components import; canvas and SVG data: URIs read resolved values via useThemeColors */
export const COLORS = {
  bg: 'var(--color-bg)',
  surface: 'var(--color-surface)',
  ink: 'var(--color-ink)',
  inkSoft: 'var(--color-ink-soft)',
  muted: 'var(--color-muted)',
  hairline: 'var(--color-hairline)',
  accent: 'var(--color-accent)',
} as const

export type Theme = 'light' | 'dark'
export const THEME_ATTR = 'data-theme'
export const THEME_KEY = 'theme'

/** px; 12 is the floor, mono labels stop being readable below it */
export const TYPE = [12, 14, 16, 18, 24, 32, 48, 72, 112] as const

export const LAYOUT = {
  /** w-full is required: mx-auto on a flex item cancels stretch, so the box shrinks to its content */
  container: 'w-full max-w-[1100px] mx-auto px-6',
  section: 'py-24 md:py-32',
  radius: '3px',
} as const

export const MOTION = {
  ui: '200ms',
  reveal: '900ms',
  ease: 'cubic-bezier(0.16, 1, 0.3, 1)',
} as const
