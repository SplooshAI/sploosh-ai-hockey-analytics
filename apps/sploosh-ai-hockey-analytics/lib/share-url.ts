import { SITE } from '@/lib/constants'

/** Canonical, shareable URL for a game page. */
export const getGameShareUrl = (gameId: number | string): string =>
  `${SITE.url}/?gameId=${encodeURIComponent(String(gameId))}`

/** Canonical, shareable URL for the app itself (no game selected). */
export const getAppShareUrl = (): string => `${SITE.url}/`

/** Absolute NHL.com URL for a game center path such as `/gamecenter/123/recap`. */
export const getGameCenterUrl = (gameCenterLink: string): string =>
  `https://www.nhl.com${gameCenterLink}`

/** A game page that opens on one play. With `replay`, the play's video opens too */
export const getPlayShareUrl = (gameId: number | string, eventId: number | string, replay = false): string =>
  `${getGameShareUrl(gameId)}&event=${encodeURIComponent(String(eventId))}${replay ? '&replay=1' : ''}`

export const linkWantsReplay = (search: string): boolean => new URLSearchParams(search).get('replay') === '1'

/** The play a link points at, only when the link is for the game on screen */
export function linkedPlayId(search: string, gameId: number): number | null {
  const params = new URLSearchParams(search)
  const eventId = Number(params.get('event'))
  return Number(params.get('gameId')) === gameId && Number.isInteger(eventId) && eventId > 0 ? eventId : null
}
