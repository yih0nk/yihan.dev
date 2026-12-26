'use client'

import type { CSSProperties } from 'react'

import { Title, useDemo, type DemoProps } from './stage'
import './cars.css'

const load = () => import('./cars')

export default function CarsDemo(props: DemoProps) {
  const ref = useDemo(load)
  return (
    <section ref={ref} className="stage full" data-dark-top>
      <canvas id="cs" className="full" role="img" aria-label="800 cars on the Manhattan road network" />
      <div className="wrap">
        <Title {...props} />
        <div className="ctl">
          <p id="say" />
          <div className="two">
            <div className="co" style={{ '--c': '#ff8a5c' } as CSSProperties}>
              <b id="s0" />
              <span>of riders pick orange</span>
              <input
                id="r0"
                style={{ '--c': '#ff8a5c' } as CSSProperties}
                type="range"
                min=".75"
                max="1.25"
                step=".005"
                defaultValue="1"
                aria-label="orange’s price"
              />
              <p>
                <span id="p0" />
                {' a ride'}
              </p>
              <p>
                {'earns '}
                <span id="e0" />
                {' per 100'}
              </p>
            </div>
            <div className="co" style={{ '--c': '#38bdf8' } as CSSProperties}>
              <b id="s1" />
              <span>of riders pick blue</span>
              <input
                id="r1"
                style={{ '--c': '#38bdf8' } as CSSProperties}
                type="range"
                min=".75"
                max="1.25"
                step=".005"
                defaultValue="1"
                aria-label="blue’s price"
              />
              <p>
                <span id="p1" />
                {' a ride'}
              </p>
              <p>
                {'earns '}
                <span id="e1" />
                {' per 100'}
              </p>
            </div>
          </div>
          <div className="row">
            <span>drag a price and watch the streets</span>
            <button type="button" className="btn" id="ans" />
          </div>
        </div>
      </div>
    </section>
  )
}
