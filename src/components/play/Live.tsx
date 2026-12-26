'use client'

import type { ReactNode } from 'react'

import { useDemo } from '@/components/projects/demos/stage'

const load = () => import('./play')

/** The play page's root; it wires up the recordings, the rally and the picture viewer inside it. */
export default function Live({ className, children }: { className: string; children: ReactNode }) {
  const ref = useDemo(load)
  return (
    <div ref={ref as React.RefObject<HTMLDivElement>} className={className}>
      {children}
    </div>
  )
}
