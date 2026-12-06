// The NHL adds a goal's video to the feed some time after the goal itself
const DAY_MS = 24 * 60 * 60 * 1000

/** Whether a goal with no video yet is likely to get one: the game is on, or started within the last day */
export function replayPending(game: { gameState?: string; startTimeUTC?: string } | undefined, now = Date.now()): boolean {
  if (game?.gameState === 'LIVE' || game?.gameState === 'CRIT') return true
  if (game?.gameState !== 'OFF' && game?.gameState !== 'FINAL') return false
  const since = now - Date.parse(game.startTimeUTC ?? '')
  return since >= 0 && since < DAY_MS
}
