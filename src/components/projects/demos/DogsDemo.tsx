'use client'

import { Title, useDemo, type DemoProps } from './stage'
import './dogs.css'

const load = () => import('./dogs')

export default function DogsDemo(props: DemoProps) {
  const ref = useDemo(load)
  return (
    <section ref={ref} className="stage band reel" data-dark-top>
      <div className="wrap">
        <Title {...props} />
        <div className="demo">
          <div className="strip">
            <canvas
              id="cv"
              role="img"
              aria-label="a drawing of a four-legged robot doing what the sentence asked"
            />
            <p id="busy" hidden />
          </div>
          <div className="desk">
            <div className="asks" role="group" aria-label="pick a request">
              <button type="button" data-run="ball">move the ball to the goal</button>
              <button type="button" data-run="hop">hop with all four feet leaving the ground</button>
              <button type="button" data-run="trot">trot forward as fast as you can</button>
            </div>
            <div className="score" aria-live="polite">
              <ol id="tries" aria-label="scores of the eight tries" />
              <p id="kept" />
            </div>
            <p id="tt" className="hint" />
          </div>
        </div>
      </div>
    </section>
  )
}
