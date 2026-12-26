'use client'

import { Title, useDemo, type DemoProps } from './stage'
import './rocket.css'

const load = () => import('./rocket')

export default function RocketDemo(props: DemoProps) {
  const ref = useDemo(load)
  return (
    <section ref={ref} className="stage full" data-dark-top>
      <canvas
        id="cs"
        className="full"
        role="img"
        aria-label="Rocket, a small two-legged robot, trying to stay standing"
      />
      <div className="wrap">
        <Title {...props}>
          <div className="clock">
            <b id="up">0.0 s</b>
            <span id="uw">on its feet</span>
          </div>
        </Title>
        <div className="ctl">
          <div className="row">
            <span>
              <i className="wide">{'practice '}</i>
              <b id="rd">round 600</b>
              {' of 600'}
            </span>
            <span>
              <i className="wide">{'stayed up '}</i>
              <b id="av">8.7 s on average</b>
            </span>
          </div>
          <div id="curve">
            <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <clipPath id="cut">
                  <rect x="0" y="-10" width="1000" height="120" />
                </clipPath>
              </defs>
              <path className="ar" />
              <path className="ar" clipPath="url(#cut)" />
              <path className="ln" />
            </svg>
            <div id="marks" />
            <i id="dot" />
            <input
              id="sl"
              type="range"
              min="0"
              max="600"
              step="1"
              defaultValue="600"
              aria-label="rounds of practice"
            />
          </div>
          <div className="row hint">
            <span>drag back to see it learn</span>
            <span className="wide">drag the robot to turn it</span>
          </div>
        </div>
      </div>
    </section>
  )
}
