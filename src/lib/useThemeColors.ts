'use client'

import { useEffect, useState } from 'react'

import { COLORS_DARK, COLORS_LIGHT, THEME_ATTR } from '@/styles/tokens'

/** same keys as a palette but plain strings, since the palettes are as const */
export type ResolvedColors = Record<keyof typeof COLORS_LIGHT, string>

/** reads colorScheme: getComputedStyle returns the custom property as raw light-dark(…) text */
export function useThemeColors(): ResolvedColors {
  const [colors, setColors] = useState<ResolvedColors>(COLORS_LIGHT)

  useEffect(() => {
    const read = () => {
      // "light dark" is the unset state: nobody has chosen, the system decides.
      const scheme = getComputedStyle(document.documentElement).colorScheme
      const dark =
        scheme === 'dark' ||
        (scheme !== 'light' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches)

      setColors(dark ? COLORS_DARK : COLORS_LIGHT)
    }

    read()

    // watch both the attribute and the OS scheme: an unset theme follows the system
    const observer = new MutationObserver(read)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: [THEME_ATTR],
    })

    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', read)

    return () => {
      observer.disconnect()
      mq.removeEventListener('change', read)
    }
  }, [])

  return colors
}
