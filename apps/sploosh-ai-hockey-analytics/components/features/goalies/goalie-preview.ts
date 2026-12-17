// What the goalie cards can show before anyone has faced a shot
import type { GoalieLine } from '@/lib/utils/goalies'
import type { GoalieStatsAnswer, SeasonStats } from '@/lib/utils/goalie-stats'

const NOT_STARTED = new Set(['FUT', 'PRE'])

/**
 * Who the box score has in net before anyone has faced a shot. It only holds numbers for a goalie who
 * has played or is marked as starting, and the mark is missing while a game is being played.
 */
export function startersFromBoxscore(gameData: any, stats: GoalieStatsAnswer): { away: GoalieLine[]; home: GoalieLine[] } {
  const roster: any[] = gameData?.rosterSpots ?? []
  const side = (teamId?: number): GoalieLine[] => roster
    .filter((spot) => spot.teamId === teamId && stats.goalies[spot.playerId]?.game)
    .map((spot) => ({
      playerId: spot.playerId,
      name: `${spot.firstName?.default ?? ''} ${spot.lastName?.default ?? ''}`.trim(),
      headshot: spot.headshot,
      returned: [],
      saves: 0,
      shotsAgainst: 0,
    }))
  return { away: side(gameData?.awayTeam?.id), home: side(gameData?.homeTeam?.id) }
}

export interface Preview {
  season?: number
  gameType?: number
  away: { playerId: number; name: string; headshot?: string; season: SeasonStats }[]
  home: Preview['away']
}

/** Each team's goalies from the game's matchup, sent only before a game */
export function previewGoalies(gameData: any, gameCenterData: any): Preview | undefined {
  const comparison = gameCenterData?.matchup?.goalieComparison
  // The last game's matchup can still be in hand just after another is picked
  if (!comparison || !NOT_STARTED.has(gameData?.gameState) || gameCenterData.id !== gameData.id) return undefined

  const side = (team: any): Preview['away'] => (team?.leaders ?? []).map((goalie: any) => {
    const [wins = 0, losses = 0, otLosses = 0] = String(goalie.record ?? '').split('-').map(Number)
    return {
      playerId: goalie.playerId,
      name: `${goalie.firstName?.default ?? ''} ${goalie.lastName?.default ?? ''}`.trim(),
      headshot: goalie.headshot,
      season: { gamesPlayed: goalie.gamesPlayed ?? 0, wins, losses, otLosses, savePctg: goalie.savePctg, goalsAgainstAvg: goalie.gaa, shutouts: goalie.shutouts ?? 0 },
    }
  })
  const away = side(comparison.awayTeam)
  const home = side(comparison.homeTeam)
  if (!away.length && !home.length) return undefined
  return {
    season: comparison.contextSeason,
    gameType: comparison.contextLabel === 'playoffs' ? 3 : comparison.contextLabel === 'preseason' ? 1 : 2,
    away,
    home,
  }
}
