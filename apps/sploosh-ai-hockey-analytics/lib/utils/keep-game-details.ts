import type { NHLEdgeGame } from '@/lib/api/nhl-edge/types/nhl-edge'

/**
 * A refreshed score from the scores feed, keeping what only the first load's game center call gave: the
 * special event, and the arena's city, which the scores feed does not send.
 */
export function keepGameDetails(game: NHLEdgeGame, previous?: NHLEdgeGame): NHLEdgeGame {
  return {
    ...game,
    specialEvent: previous?.specialEvent,
    venueLocation: game.venueLocation ?? previous?.venueLocation,
  }
}
