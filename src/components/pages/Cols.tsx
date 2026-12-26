import type { ReactNode } from 'react'

import Contents from './Contents'

export interface PageSection {
  /** Present on a section that gets a heading and a contents entry. */
  id?: string
  label?: ReactNode
  title?: ReactNode
  body: ReactNode
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <span className="lab">{label}</span>
      {children}
    </div>
  )
}

export default function Cols({ rail, sections, end }: { rail: ReactNode; sections: PageSection[]; end?: ReactNode }) {
  const entries = sections.flatMap((s) => (s.id ? { id: s.id, label: s.label } : []))
  return (
    <div className="cols">
      <aside className="side">
        <div className="rail">{rail}</div>
        {entries.length >= 2 && <Contents entries={entries} />}
      </aside>
      <div className="tx">
        {sections.map((s, i) =>
          s.id ? (
            <section key={s.id} id={s.id}>
              <h2>{s.title}</h2>
              {s.body}
            </section>
          ) : (
            <section key={i}>{s.body}</section>
          ),
        )}
        {end}
      </div>
    </div>
  )
}
