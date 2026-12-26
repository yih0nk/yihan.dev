import fs from 'fs'
import path from 'path'

import Image from 'next/image'
import { Fragment, type ReactNode } from 'react'

const SIZES = '(max-width: 767px) 100vw, (max-width: 1099px) 70vw, 676px'

function Figure({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure>
      {children}
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

/** A hundred squares with the given ones filled in: "n in every 100". */
function Dots({ on }: { on: number[] }) {
  return (
    <div className="dots">
      {Array.from({ length: 100 }, (_, i) => (
        <i key={i} className={on.includes(i) ? 'x' : undefined} />
      ))}
    </div>
  )
}

const MISSED_BEFORE = [2, 7, 8, 11, 13, 19, 28, 30, 37, 38, 50, 51, 61, 66, 70, 92, 97]
const MISSED_AFTER = [13, 30, 38, 92]

// how many times faster fast-mafft ran on each dataset, mean of three runs
const SPEEDUPS: [string, number][] = [
  ['rnasim25k', 43.9],
  ['homfam_rvp', 36.0],
  ['rnasim50k', 35.0],
  ['16S.B.ALL', 28.7],
  ['homfam_sdr', 22.2],
  ['homfam_p450', 21.8],
  ['homfam_Acetyltransf', 19.2],
  ['rnasim20k', 13.4],
  ['rnasim10k', 11.7],
  ['16S.3', 11.7],
  ['16S.T', 11.6],
  ['rnasim5k', 10.1],
]

// one line of the reward Claude wrote: the name it gave the term, then the rest
const REWARD: [string, string][] = [
  ["'approach'", ': 1.0 * jnp.clip(jnp.dot(v, aim_dir), -0.3, 0.8) * off,'],
  ["'progress'", ": 5.0 * jnp.clip(state['target_to_goal_speed'], -0.5, 1.0),"],
  ["'in_goal'", ':  2.5 * in_goal,'],
  ["'centre'", ':   1.5 * in_goal * centre,'],
  ["'settle'", ':   1.0 * in_goal * central * still,'],
  ["'no_bounce'", ": -0.5 * jnp.square(state['base_lin_vel'][2]),"],
]

/** A line chart frame: three labelled gridlines, the line, and labels under the ends. */
function Chart({ label, height, ticks, points, under }: { label: string; height: number; ticks: [number, string][]; points: [number, number][]; under: ReactNode }) {
  return (
    <div className="box">
      <svg viewBox={`0 0 700 ${height}`} width="100%" role="img" aria-label={label}>
        {ticks.map(([y, text]) => (
          <g key={text}>
            <path d={`M46 ${Math.round(y)}H686`} stroke="var(--hl)" />
            <text x="0" y={Math.round(y + 4)}>
              {text}
            </text>
          </g>
        ))}
        <path
          d={`M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`}
          fill="none"
          stroke="var(--ac)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {under}
      </svg>
    </div>
  )
}

/** Share of riders against price gap: the logit rule the simulation's riders follow. */
function RiderCurve() {
  const x = (gap: number) => 46 + ((gap + 3) / 6) * 640
  const y = (share: number) => 12 + (1 - share) * 188
  const points = Array.from({ length: 61 }, (_, i): [number, number] => {
    const gap = (i - 30) / 10
    return [x(gap), y(1 / (1 + Math.exp(-gap)))]
  })
  return (
    <Chart
      label="share of riders rises in an S curve as a company gets cheaper"
      height={240}
      ticks={[0, 0.5, 1].map((share) => [y(share), `${share * 100}%`])}
      points={points}
      under={
        <>
          <text x="46" y="232">
            $3 more
          </text>
          <text x={x(0)} y="232" textAnchor="middle">
            same price
          </text>
          <text x="686" y="232" textAnchor="end">
            $3 cheaper
          </text>
        </>
      }
    />
  )
}

/** Seconds upright over the training run, from the same file the opening demo replays. */
function TrainingCurve() {
  const file = path.join(process.cwd(), 'public/demos/rocket-play.json')
  const curve: [number, number][] = JSON.parse(fs.readFileSync(file, 'utf8')).curve
  const y = (seconds: number) => 14 + ((10 - seconds) / 10) * 202
  return (
    <Chart
      label="time upright climbs from about half a second to almost nine seconds"
      height={250}
      ticks={[0, 5, 10].map((seconds) => [y(seconds), `${seconds} s`])}
      points={curve.map(([, seconds], i) => [46 + (i / (curve.length - 1)) * 640, y(seconds)])}
      under={
        <>
          <text x="46" y="244">
            start of training
          </text>
          <text x="686" y="244" textAnchor="end">
            end
          </text>
        </>
      }
    />
  )
}

/** The figures each project's write-up can place with {fig:name}. */
export const FIGURES: Record<string, Record<string, ReactNode>> = {
  'halo-scrubber': {
    video: (
      <Figure key="video" caption="The launch video, 20 seconds, no sound.">
        <video
          src="/videos/halo-scrubber.mp4"
          poster="/images/projects/halo-launch.jpg"
          style={{ aspectRatio: '16/9', background: '#000' }}
          muted
          loop
          playsInline
          controls
          preload="none"
        />
      </Figure>
    ),
    pair: (
      <Figure key="pair" caption="Out of every 100 private details, how many are still in the text. Measured on 592 texts.">
        <div className="box pair">
          <div>
            <h3>16.6%</h3>
            <p>missed before training</p>
            <Dots on={MISSED_BEFORE} />
          </div>
          <div>
            <h3>4.1%</h3>
            <p>missed after training</p>
            <Dots on={MISSED_AFTER} />
          </div>
        </div>
      </Figure>
    ),
  },
  'fast-mafft': {
    bars: (
      <Figure
        key="bars"
        caption="How many times faster fast-mafft ran on each of the 12 datasets, averaged over three runs. The slowest single run was 9.98×."
      >
        <div className="box bars">
          {SPEEDUPS.map(([name, times]) => (
            <Fragment key={name}>
              <span>{name}</span>
              <div>
                <i style={{ width: `${((times / 43.9) * 82).toFixed(1)}%` }} />
                {times}×
              </div>
            </Fragment>
          ))}
        </div>
      </Figure>
    ),
  },
  rewardsmith: {
    code: (
      <Figure key="code" caption="Part of the reward Claude wrote for the best ball run (round 2, try 1). Each line pays the robot for one thing.">
        <pre className="box code">
          {'return {\n'}
          {REWARD.map(([name, rest]) => (
            <span key={name}>
              {'    '}
              <b>{name}</b>
              {rest}
              {'\n'}
            </span>
          ))}
          {'    ...'}
        </pre>
      </Figure>
    ),
  },
  trove: {
    shot: (
      <Figure key="shot" caption="Trove, the back office we built for cafes.">
        <Image
          src="/images/projects/trove.jpg"
          alt="Trove, the back-of-house platform built for cafes"
          width={2450}
          height={1374}
          sizes={SIZES}
        />
      </Figure>
    ),
  },
  'claude-code-wrapped': {
    cards: (
      <Figure key="cards" caption="The three cards: a receipt, a terminal and a player card. Made-up numbers.">
        <div className="three">
          {['receipt', 'terminal', 'player'].map((card) => (
            <Image
              key={card}
              src={`/images/projects/wrapped-cards/${card}.png`}
              alt={`the ${card} card`}
              width={720}
              height={900}
              sizes="(max-width: 767px) 33vw, 220px"
            />
          ))}
        </div>
      </Figure>
    ),
  },
  holobench: {
    led: (
      <Figure key="led" caption="An early prototype of the LED panels, which show the minifigure piece you’re holding.">
        <Image
          src="/images/projects/holobench.jpg"
          alt="two LED panels showing a minifigure piece"
          width={1600}
          height={1200}
          sizes={SIZES}
        />
      </Figure>
    ),
  },
  'robotaxi-simulation': {
    logit: (
      <Figure
        key="logit"
        caption="The rule riders use in the simulation, on price alone: how many pick a company as it gets cheaper than the other one."
      >
        <RiderCurve />
      </Figure>
    ),
  },
  'rocket-robot': {
    curve: (
      <Figure
        key="curve"
        caption="How long an average copy stayed up, out of a possible 10 seconds, in the April 26 training run. The robot at the top is that run’s real saved controllers, replayed in MuJoCo, a different simulator from the one it trained in. His average there is about the same."
      >
        <TrainingCurve />
      </Figure>
    ),
  },
}
