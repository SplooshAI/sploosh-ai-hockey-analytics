import type { NHLEdgeGame } from '@/lib/api/nhl-edge/types/nhl-edge'
import { NHL_EDGE_ENDPOINTS } from '@/lib/api/nhl-edge/endpoints'
import { fetchSharedNHLEdge } from './shared'

/**
 * The scores feed does not send a game's special event or its arena's city, and neither changes during a
 * game. Asking for them here, and keeping them for hours, spares every visitor a request per game.
 */
export const DETAILS_TTL_MS = 6 * 3_600_000
const MAX_GAMES = 200

type Details = Pick<NHLEdgeGame, 'specialEvent' | 'venueLocation'>
const kept = new Map<string, { details: Details; expires: number }>()

export function clearGameDetails() {
  kept.clear()
}

async function detailsFor(gameId: string): Promise<Details> {
  const known = kept.get(gameId)
  if (known && known.expires > Date.now()) return known.details
  const { specialEvent, venueLocation } = await fetchSharedNHLEdge<NHLEdgeGame>(NHL_EDGE_ENDPOINTS.gameCenter(gameId))
  const details = { specialEvent, venueLocation }
  kept.delete(gameId)
  kept.set(gameId, { details, expires: Date.now() + DETAILS_TTL_MS })
  while (kept.size > MAX_GAMES) kept.delete(kept.keys().next().value as string)
  return details
}

/** Each game with its fixed details. One the NHL will not answer for is passed on as it came */
export function withGameDetails<T extends { id: number }>(games: T[]): Promise<T[]> {
  return Promise.all(
    games.map(async (game) => {
      try {
        const { specialEvent, venueLocation } = await detailsFor(String(game.id))
        return { ...game, ...(specialEvent ? { specialEvent } : {}), ...(venueLocation ? { venueLocation } : {}) }
      } catch {
        return game
      }
    })
  )
}
