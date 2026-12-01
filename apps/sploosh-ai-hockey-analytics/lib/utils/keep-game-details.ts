import type { NHLEdgeGame } from '@/lib/api/nhl-edge/types/nhl-edge'

/**
 * A refreshed score, keeping the special event and arena city from an earlier answer when this one came
 * without them.
 */
export function keepGameDetails(game: NHLEdgeGame, previous?: NHLEdgeGame): NHLEdgeGame {
  return {
    ...game,
    specialEvent: game.specialEvent ?? previous?.specialEvent,
    venueLocation: game.venueLocation ?? previous?.venueLocation,
  }
}
