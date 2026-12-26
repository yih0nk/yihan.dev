'use client'

import { useEffect, useRef, type ReactNode } from 'react'

export interface DemoProps {
  title: string
  line: string
}

/** The project's name and one-line pitch, bottom-left of the opening band. */
export function Title({ title, line, children }: DemoProps & { children?: ReactNode }) {
  return (
    <div className="ttl">
      <h1>{title}</h1>
      <p>{line}</p>
      {children}
    </div>
  )
}

type Loader = () => Promise<{ mount: (root: HTMLElement) => () => void }>

/** Loads a demo's code once its markup is on the page, and takes it down again on the way out. */
export function useDemo(load: Loader) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    let gone = false
    let end: (() => void) | undefined
    load()
      .then(({ mount }) => {
        if (!gone) end = mount(root)
      })
      .catch((error) => console.error('demo failed to start', error))
    return () => {
      gone = true
      end?.()
    }
  }, [load])
  return ref
}
