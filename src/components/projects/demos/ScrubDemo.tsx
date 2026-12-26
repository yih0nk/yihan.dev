'use client'

import { Title, useDemo, type DemoProps } from './stage'
import './scrub.css'

export const loadScrub = () => import('./scrub')

/** The email and the line you drag down it: on the project page and as the lead on /work. */
export function ScrubDoc() {
  return (
    <div id="doc">
      <div className="bar">
        <i style={{ background: '#ff5f57' }} />
        <i style={{ background: '#febc2e' }} />
        <i style={{ background: '#28c840' }} />
        <span>Unpaid invoice (draft)</span>
      </div>
      <pre />
      <div
        className="scan"
        role="slider"
        tabIndex={0}
        aria-label="scrub the email"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
      />
    </div>
  )
}

export default function ScrubDemo(props: DemoProps) {
  const ref = useDemo(loadScrub)
  return (
    <section ref={ref} className="stage band" data-dark-top>
      <div className="wrap">
        <Title {...props} />
        <div className="demo">
          <ScrubDoc />
          <p className="hint" style={{ marginTop: '18px' }}>pull the line down to scrub the email</p>
        </div>
      </div>
    </section>
  )
}
