'use client'

import { Title, useDemo, type DemoProps } from './stage'
import './lego.css'

const load = () => import('./lego')

export default function LegoDemo(props: DemoProps) {
  const ref = useDemo(load)
  return (
    <section ref={ref} className="stage full" data-dark-top>
      <canvas id="cs" className="full" role="img" aria-label="a LEGO set in 3D" />
      <div className="wrap">
        <Title {...props} />
        <div className="ctl">
          <div className="set" style={{ marginBottom: '12px' }}>
            <button type="button" className="btn" data-set="xwing">X-wing</button>
            <button type="button" className="btn" data-set="atat-mini">mini AT-AT</button>
            <button type="button" className="btn" data-set="shuttle-mini">mini shuttle</button>
          </div>
          <input id="sl" type="range" min="1" max="94" defaultValue="94" aria-label="building step" />
          <div className="row">
            <span id="dy">opening the box…</span>
            <button type="button" className="btn" id="bd">build it</button>
          </div>
          <p style={{ marginTop: '12px' }}>drag to turn it. in HoloBench you pinch the air instead.</p>
        </div>
      </div>
    </section>
  )
}
