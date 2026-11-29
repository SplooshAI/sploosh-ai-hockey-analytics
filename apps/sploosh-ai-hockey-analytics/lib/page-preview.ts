import { SITE } from '@/lib/constants'
import { getShareGameId } from '@/lib/game-share-card'
import { getGameShareUrl } from '@/lib/share-url'

/**
 * Safari hands Messages the preview tags of the page on screen when its address is copied or shared.
 * Picking a game changes the address without loading a page, so the tags have to be moved along too.
 */
export function syncPagePreview(search: string = window.location.search) {
  const meta = (key: string) => document.querySelector<HTMLMetaElement>(`meta[property="${key}"], meta[name="${key}"]`)
  const named = meta('og:url')
  if (!named) return

  const gameId = getShareGameId(new URLSearchParams(search).get('gameId') ?? undefined)
  // Tags that already name this game stay, so a shared play keeps the wording it was loaded with
  const current = new URL(named.content, SITE.url).searchParams.get('gameId')
  if (current === (gameId ?? null)) return

  const image = `${SITE.url}${gameId ? `/api/share-image?gameId=${gameId}` : '/opengraph-image'}`
  const values: Record<string, string> = {
    'og:url': gameId ? getGameShareUrl(gameId) : SITE.url,
    'og:title': SITE.name,
    'twitter:title': SITE.name,
    'og:description': SITE.description,
    'twitter:description': SITE.description,
    'og:image': image,
    'twitter:image': image,
    'og:image:alt': gameId ? 'NHL game card from Sploosh.AI Hockey Analytics' : SITE.name,
    'twitter:image:alt': gameId ? 'NHL game card from Sploosh.AI Hockey Analytics' : SITE.name,
  }
  for (const [key, value] of Object.entries(values)) meta(key)?.setAttribute('content', value)
}
