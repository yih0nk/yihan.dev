import type { ReactNode } from 'react'

import type { PageSection } from '@/components/pages/Cols'
import { sectionId } from '@/lib/sections'
import type { WriteupBlock, WriteupSection } from '@/lib/writeups'

/** A run of write-up text, with `code` and [links](url) turned into elements. */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
        if (!link) return part
        return (
          <a key={i} href={link[2]} target="_blank" rel="noopener">
            {link[1]}
          </a>
        )
      })}
    </>
  )
}

function Block({ block, figures }: { block: WriteupBlock; figures: Record<string, ReactNode> }) {
  if (block.kind === 'text') {
    return (
      <p>
        <Inline text={block.text} />
      </p>
    )
  }
  if (block.kind === 'figure') {
    if (!(block.name in figures)) throw new Error(`write-up asks for a figure that does not exist: ${block.name}`)
    return figures[block.name]
  }
  const caption = block.caption && (
    <figcaption>
      <Inline text={block.caption} />
    </figcaption>
  )
  if (block.kind === 'code') {
    return (
      <figure>
        <pre className="box code">{block.code}</pre>
        {caption}
      </figure>
    )
  }
  return (
    <figure>
      <div className="box tbw">
        <table className="tb">
          <thead>
            <tr>
              {block.head.map((cell, i) => (
                <th key={i}>
                  <Inline text={cell} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, i) => (
                  <td key={i}>
                    <Inline text={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption}
    </figure>
  )
}

/** A parsed write-up as the sections the two-column layout takes. */
export function writeupSections(sections: WriteupSection[], figures: Record<string, ReactNode>): PageSection[] {
  return sections.map((section) => ({
    id: section.label ? sectionId(section.label) : undefined,
    label: section.label && <Inline text={section.label} />,
    title: section.title && <Inline text={section.title} />,
    body: section.blocks.map((block, i) => <Block key={i} block={block} figures={figures} />),
  }))
}
