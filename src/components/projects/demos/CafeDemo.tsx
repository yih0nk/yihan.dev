'use client'

import type { CSSProperties } from 'react'

import { Title, useDemo, type DemoProps } from './stage'
import './cafe.css'

const load = () => import('./cafe')

export default function CafeDemo(props: DemoProps) {
  const ref = useDemo(load)
  return (
    <section ref={ref} className="stage cafe" data-dark-top>
      <div className="wrap">
        <Title {...props} />
        <div className="demo">
          <div className="shop">
            <div className="jars">
              <div className="jar" id="j-milk" style={{ '--c': '#f3eee2', '--line': '27%' } as CSSProperties}>
                <div className="gl">
                  <i className="liq" />
                  <i className="ln2" />
                </div>
                <b />
                <span>whole milk</span>
              </div>
              <div className="jar" id="j-oat" style={{ '--c': '#dcc7a0', '--line': '29%' } as CSSProperties}>
                <div className="gl">
                  <i className="liq" />
                  <i className="ln2" />
                </div>
                <b />
                <span>oat milk</span>
              </div>
              <div className="jar" id="j-beans" style={{ '--c': '#7b4a2b', '--line': '26%' } as CSSProperties}>
                <div className="gl">
                  <i className="liq" />
                  <i className="ln2" />
                </div>
                <b />
                <span>espresso</span>
              </div>
              <div className="jar" id="j-matcha" style={{ '--c': '#8fb04e', '--line': '25%' } as CSSProperties}>
                <div className="gl">
                  <i className="liq" />
                  <i className="ln2" />
                </div>
                <b />
                <span>matcha</span>
              </div>
            </div>
            <div className="menu">
              <button type="button" data-drink="latte">
                <svg viewBox="0 0 48 60" width="40" height="50" aria-hidden="true">
                  <path d="M7 4h34l-4 50a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3Z" fill="rgba(255,255,255,.12)" />
                  <path d="M8.4 20h31.2L37 54a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3Z" fill="#8a5a37" />
                  <path d="M8.4 20h31.2l-1.1 13c-9-5-19 5-29 0Z" fill="#efe2cd" />
                </svg>
                <span>latte</span>
              </button>
              <button type="button" data-drink="iced">
                <svg viewBox="0 0 48 60" width="40" height="50" aria-hidden="true">
                  <path d="M7 4h34l-4 50a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3Z" fill="rgba(255,255,255,.12)" />
                  <path d="M8.4 20h31.2L37 54a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3Z" fill="#eef0dc" />
                  <path d="M8.4 20h31.2l-1.1 13c-9-5-19 5-29 0Z" fill="#7d9d45" />
                  <rect
                    x="15"
                    y="24"
                    width="8"
                    height="8"
                    rx="2"
                    fill="rgba(255,255,255,.35)"
                    transform="rotate(-14 19 28)"
                  />
                  <rect
                    x="26"
                    y="27"
                    width="8"
                    height="8"
                    rx="2"
                    fill="rgba(255,255,255,.3)"
                    transform="rotate(18 30 31)"
                  />
                </svg>
                <span>iced matcha</span>
              </button>
              <button type="button" data-drink="cortado">
                <svg viewBox="0 0 48 60" width="40" height="50" aria-hidden="true">
                  <path d="M7 4h34l-4 50a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3Z" fill="rgba(255,255,255,.12)" />
                  <path d="M8.4 20h31.2L37 54a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3Z" fill="#5d3a22" />
                  <path d="M8.4 20h31.2l-1.1 13c-9-5-19 5-29 0Z" fill="#d9b98f" />
                </svg>
                <span>cortado</span>
              </button>
              <button type="button" data-drink="oatlatte">
                <svg viewBox="0 0 48 60" width="40" height="50" aria-hidden="true">
                  <path d="M7 4h34l-4 50a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3Z" fill="rgba(255,255,255,.12)" />
                  <path d="M8.4 20h31.2L37 54a4 4 0 0 1-4 3H15a4 4 0 0 1-4-3Z" fill="#a97b4f" />
                  <path d="M8.4 20h31.2l-1.1 13c-9-5-19 5-29 0Z" fill="#f4ecd9" />
                </svg>
                <span>oat latte</span>
              </button>
            </div>
            <div className="row hint">
              <span>ring up a drink. below the dashed line, Trove reorders.</span>
              <button type="button" className="btn" id="rush">morning rush</button>
            </div>
          </div>
          <div className="paper">
            <div className="roll">
              <h3>today at the cafe</h3>
              <p id="sold" />
              <div id="log" aria-live="polite" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
