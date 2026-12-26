'use client'

import { Title, useDemo, type DemoProps } from './stage'
import './sky.css'

const load = () => import('./sky')

export default function SkyDemo(props: DemoProps) {
  const ref = useDemo(load)
  return (
    <section ref={ref} className="stage full" data-dark-top>
      <canvas id="cs" className="full" role="img" aria-label="a sky of unlabeled lights" />
      <div className="wrap">
        <Title {...props} />
        <div className="ctl">
          <p id="say" style={{ minHeight: '40px', color: '#fff' }} aria-live="polite">
            Three of these lights are planets. Move time, then click the ones that drift.
          </p>
          <input id="sl" type="range" min="0" max="200" step=".5" defaultValue="62" aria-label="day" />
          <div className="row">
            <span id="dy" />
            <span id="ct" />
            <button type="button" className="btn" id="rv">show me</button>
          </div>
        </div>
      </div>
    </section>
  )
}
