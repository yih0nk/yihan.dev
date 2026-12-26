'use client'

import { Title, useDemo, type DemoProps } from './stage'
import './wrapped.css'

const load = () => import('./wrapped')

export default function WrappedDemo(props: DemoProps) {
  const ref = useDemo(load)
  return (
    <section ref={ref} className="stage band" data-dark-top>
      <div className="wrap">
        <Title {...props} />
        <div className="demo">
          <div id="term">
            <div className="tbar">
              <i />
              <i />
              <i />
              <span>zsh</span>
            </div>
            <p>
              {'~ $ '}
              <span id="type" />
              <i className="cur" />
            </p>
            <p id="out" />
            <button type="button" className="btn" id="go" hidden>press enter</button>
          </div>
          <p id="hint" className="hint" style={{ marginTop: '16px', color: '#fff' }}>
            this runs the real thing, on a made-up year
          </p>
        </div>
      </div>
    </section>
  )
}
