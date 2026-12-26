'use client'

import { Title, useDemo, type DemoProps } from './stage'
import './align.css'

const load = () => import('./align')

export default function AlignDemo(props: DemoProps) {
  const ref = useDemo(load)
  return (
    <section ref={ref} className="stage" data-dark-top>
      <div className="wrap">
        <Title {...props} />
        <div className="demo">
          <div className="lane">
            <div className="row">
              <span>fast-mafft</span>
              <span className="stt" id="sa" />
              <b id="ta" />
            </div>
            <canvas id="ca" role="img" aria-label="fast-mafft lining up sequences" />
          </div>
          <div className="lane">
            <div className="row">
              <span>MAFFT</span>
              <span className="stt" id="sb" />
              <b id="tb" />
            </div>
            <canvas id="cb" role="img" aria-label="MAFFT lining up sequences" />
          </div>
          <input
            id="tl"
            type="range"
            min="0"
            max="2517.5"
            step=".5"
            defaultValue="0"
            aria-label="time since both started"
          />
          <div className="row hint">
            <span id="same" />
            <button type="button" className="btn" id="go">play</button>
          </div>
        </div>
      </div>
    </section>
  )
}
