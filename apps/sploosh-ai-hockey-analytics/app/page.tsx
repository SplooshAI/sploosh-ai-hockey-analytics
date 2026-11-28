import type { Metadata } from 'next'
import { SITE } from '@/lib/constants'
import { getGameShareUrl } from '@/lib/share-url'
import { getShareGameId } from '@/lib/game-share-card'
import Home from './home'

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ gameId?: string | string[] }>
}): Promise<Metadata> {
  const gameId = getShareGameId((await searchParams).gameId)
  const image = gameId
    ? { url: `/api/share-image?gameId=${gameId}`, width: 1200, height: 630, alt: 'NHL game card from Sploosh.AI Hockey Analytics' }
    : { url: '/opengraph-image', width: 1200, height: 630, alt: SITE.name }

  return {
    openGraph: {
      type: 'website',
      siteName: SITE.name,
      title: SITE.name,
      description: SITE.description,
      url: gameId ? getGameShareUrl(gameId) : SITE.url,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: SITE.name,
      description: SITE.description,
      images: [image],
    },
  }
}

export default Home
