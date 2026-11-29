import type { Metadata } from 'next'
import { SITE } from '@/lib/constants'
import { getGameShareUrl, getPlayShareUrl } from '@/lib/share-url'
import { getSharePlayId, playSummary, type ShareFeed } from '@/lib/play-share'
import { fetchNHLEdge } from '@/lib/api/nhl-edge/server/client'
import { NHL_EDGE_ENDPOINTS } from '@/lib/api/nhl-edge/endpoints'
import { getShareGameId } from '@/lib/game-share-card'
import { prewarmShareImage } from '@/lib/share-image-cache'
import Home from './home'

// The preview's wording for a shared play. Without the feed, the game's wording still works
async function sharedPlay(gameId: string, eventId: number) {
  try {
    const game = await fetchNHLEdge<ShareFeed>(NHL_EDGE_ENDPOINTS.playByPlay(gameId), { signal: AbortSignal.timeout(2500) })
    const play = playSummary(game, eventId)
    return play && {
      title: `${play.headline} | ${game.awayTeam.abbrev} ${play.score.away}, ${game.homeTeam.abbrev} ${play.score.home}`,
      description: [play.clock ? `${play.period}, ${play.clock} left` : play.period, ...play.lines, play.replay ? 'Watch the replay.' : '']
        .filter(Boolean).join(' · '),
      replay: play.replay,
    }
  } catch {
    return null
  }
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ gameId?: string | string[]; event?: string | string[]; replay?: string | string[] }>
}): Promise<Metadata> {
  const params = await searchParams
  const gameId = getShareGameId(params.gameId)
  const eventId = gameId ? getSharePlayId(params.event) : null
  if (gameId) prewarmShareImage(`/api/share-image?gameId=${gameId}${eventId ? `&event=${eventId}` : ''}`)
  const play = gameId && eventId ? await sharedPlay(gameId, eventId) : null
  const title = play?.title ?? SITE.name
  const description = play?.description ?? SITE.description
  // Previews are cached by this address, so it has to name the play or they all collapse into the game
  const pageUrl = !gameId ? SITE.url
    : play && eventId ? getPlayShareUrl(gameId, eventId, play.replay && params.replay === '1') : getGameShareUrl(gameId)
  const image = gameId
    ? { url: `/api/share-image?gameId=${gameId}${play ? `&event=${eventId}` : ''}`, width: 1200, height: 630, alt: play?.title ?? 'NHL game card from Sploosh.AI Hockey Analytics' }
    : { url: '/opengraph-image', width: 1200, height: 630, alt: SITE.name }

  return {
    openGraph: {
      type: 'website',
      siteName: SITE.name,
      title,
      description,
      url: pageUrl,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  }
}

export default Home
