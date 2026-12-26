import { unstable_cache } from 'next/cache'

import { getWeeklyArtists } from '@/lib/plays'
import { isConfigured } from '@/lib/spotify'

/** The sentence shows at most this many names. */
const TOP_N = 5
const HOUR = 60 * 60

// kept for an hour; a lookup that finds nothing throws, so a failure is not kept
const weekly = unstable_cache(
  async () => {
    const artists = await getWeeklyArtists()
    if (!artists?.length) throw new Error('no top artists')
    return artists.slice(0, TOP_N)
  },
  ['play-top-artists'],
  { revalidate: HOUR },
)

/** "On repeat lately:" and who, sent with the page so the paragraph never grows after loading. */
export default async function OnRotation() {
  if (!isConfigured()) return null
  const artists = await weekly().catch(() => null)
  if (!artists) return null

  return (
    <>
      {' On repeat lately: '}
      {artists.map((artist, i) => (
        <span key={artist.url}>
          {i > 0 && (i === artists.length - 1 ? ' and ' : ', ')}
          <a href={artist.url} target="_blank" rel="noreferrer" className="plain">
            {artist.name}
          </a>
        </span>
      ))}
      .
    </>
  )
}
