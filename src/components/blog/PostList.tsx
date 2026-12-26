'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useMemo, useState } from 'react'

import { CATEGORY_DESCRIPTIONS, formatShortDate, type PostCategory } from '@/lib/blogMeta'
import type { PostMeta } from '@/lib/mdx'

// the filter shows once there is something to filter: two categories in use and six posts
const MIN_CATEGORIES = 2
const MIN_POSTS = 6

/** One post in the index: when, what, a line about it, and its picture small. */
function Row({ post, pinned }: { post: PostMeta; pinned?: boolean }) {
  const art = post.opener?.art ?? post.image
  return (
    <Link className="ixr" href={`/writing/${post.slug}`}>
      <i className="tag">
        {pinned ? (
          'start here'
        ) : (
          <>
            <span>{formatShortDate(post.date)}</span>
            {post.updated && <span>updated {formatShortDate(post.updated)}</span>}
          </>
        )}
      </i>
      <span className="w">
        <b>{post.title}</b>
        {post.excerpt && <span>{post.excerpt}</span>}
      </span>
      {art && (
        <span className={post.opener?.cut ? 'th cut' : 'th'} style={post.opener?.cut ? undefined : { background: post.opener?.color }}>
          <Image src={art} alt="" width={216} height={144} sizes="108px" />
        </span>
      )}
    </Link>
  )
}

/** The writing index: the welcome post pinned on top, then everything else, newest first. */
export default function PostList({
  welcome,
  posts,
  counts,
}: {
  welcome: PostMeta | null
  posts: PostMeta[]
  counts: Record<PostCategory, number>
}) {
  const [active, setActive] = useState<Set<PostCategory>>(new Set())

  const available = useMemo(
    () => (Object.keys(counts) as PostCategory[]).filter((c) => counts[c] > 0),
    [counts],
  )
  const shown = useMemo(
    () => (active.size === 0 ? posts : posts.filter((p) => active.has(p.category as PostCategory))),
    [posts, active],
  )
  const toggle = (c: PostCategory) =>
    setActive((prev) => {
      const next = new Set(prev)
      if (next.has(c)) next.delete(c)
      else next.add(c)
      return next
    })
  const about = active.size === 1 ? CATEGORY_DESCRIPTIONS[[...active][0]] : ''

  return (
    <>
      {available.length >= MIN_CATEGORIES && posts.length >= MIN_POSTS && (
        <div className="flt">
          <button type="button" onClick={() => setActive(new Set())} aria-pressed={active.size === 0}>
            all
          </button>
          {available.map((c) => (
            <button key={c} type="button" onClick={() => toggle(c)} aria-pressed={active.has(c)}>
              {c} <span aria-hidden>{counts[c]}</span>
            </button>
          ))}
          {about && <span className="about">{about}</span>}
        </div>
      )}

      {welcome && active.size === 0 && <Row post={welcome} pinned />}
      {shown.map((post) => (
        <Row key={`${post.category}/${post.slug}`} post={post} />
      ))}
    </>
  )
}
