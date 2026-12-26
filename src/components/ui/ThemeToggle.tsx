'use client'

import { useEffect, useState } from 'react'

import { COLORS, FONTS, THEME_ATTR, THEME_KEY, type Theme } from '@/styles/tokens'

/** a placeholder until mounted: the theme is unknown during SSR and a guess would mismatch */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null)

  useEffect(() => {
    // read the attribute the inline script in layout.tsx set, so the two cannot disagree
    const attr = document.documentElement.getAttribute(THEME_ATTR)
    if (attr === 'light' || attr === 'dark') {
      setTheme(attr)
      return
    }
    setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  }, [])

  // with no stored choice the page follows the OS live, so the icon has to follow it too
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => {
      if (document.documentElement.hasAttribute(THEME_ATTR)) return
      setTheme(e.matches ? 'dark' : 'light')
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.setAttribute(THEME_ATTR, next)
    try {
      window.localStorage.setItem(THEME_KEY, next)
    } catch {
      // Private mode. Applies for this page view, just will not survive a reload.
    }
  }

  // Same box as the button, so the bar does not reflow when this settles.
  if (theme === null) {
    return <span aria-hidden className="block h-5 w-5" />
  }

  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggle}
      // Says what the button DOES, not what the page currently is.
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className="block cursor-pointer transition-opacity duration-200 hover:opacity-60"
      style={{ fontFamily: FONTS.mono, color: COLORS.muted }}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        aria-hidden
      >
        {isDark ? (
          // A sun, for the light it switches to.
          <>
            <circle cx="10" cy="10" r="3.6" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="10"
                y1="2.6"
                x2="10"
                y2="4.6"
                transform={`rotate(${deg} 10 10)`}
              />
            ))}
          </>
        ) : (
          // one path, not a circle with a punch-out: a mask would need a hardcoded page colour
          <path d="M16 12.3A6.8 6.8 0 0 1 7.7 4a6.9 6.9 0 1 0 8.3 8.3Z" />
        )}
      </svg>
    </button>
  )
}
