/**
 * The numbers on the goalie cards. This game's come from the NHL's box score, the season's from each
 * team's club stats.
 */
import { NHL_EDGE_ENDPOINTS } from '@/lib/api/nhl-edge/endpoints'
import type { GoalieStats, GoalieStatsAnswer, SeasonStats } from '@/lib/utils/goalie-stats'
import { fetchSharedNHLEdge } from './shared'

export function parseBoxscore(box: any): Record<number, GoalieStats> {
  const found: Record<number, GoalieStats> = {}
  for (const side of ['away', 'home'] as const) {
    for (const row of box?.playerByGameStats?.[`${side}Team`]?.goalies ?? []) {
      const played = Boolean(row.toi && row.toi !== '00:00')
      if (!played && !row.starter) continue
      found[row.playerId] = {
        teamId: box[`${side}Team`]?.id,
        starter: Boolean(row.starter),
        game: {
          saves: row.saves ?? 0,
          shots: row.shotsAgainst ?? 0,
          goalsAgainst: row.goalsAgainst ?? 0,
          timeInNet: row.toi ?? '00:00',
          decision: row.decision || undefined,
        },
      }
    }
  }
  return found
}

export function parseClubStats(club: any): Record<number, SeasonStats> {
  return Object.fromEntries((club?.goalies ?? []).map((row: any) => [row.playerId, {
    gamesPlayed: row.gamesPlayed ?? 0,
    wins: row.wins ?? 0,
    losses: row.losses ?? 0,
    otLosses: row.overtimeLosses ?? 0,
    ties: row.ties,
    savePctg: row.shotsAgainst ? row.savePercentage : undefined,
    goalsAgainstAvg: row.timeOnIce ? row.goalsAgainstAverage : undefined,
    shutouts: row.shutouts ?? 0,
  }]))
}

/** Either half can be missing: the box score before a game, a team's season before it has played */
export async function fetchGoalieStats(gameId: string): Promise<GoalieStatsAnswer> {
  const game = await fetchSharedNHLEdge<any>(NHL_EDGE_ENDPOINTS.playByPlay(gameId))
  const teams = [game.awayTeam, game.homeTeam]
  const optional = (endpoint: string) => fetchSharedNHLEdge<any>(endpoint).catch(() => null)
  const [box, ...clubs] = await Promise.all([
    optional(NHL_EDGE_ENDPOINTS.boxscore(gameId)),
    ...teams.map((team) => optional(NHL_EDGE_ENDPOINTS.clubStats(team.abbrev, game.season, game.gameType))),
  ])

  const goalies = parseBoxscore(box)
  clubs.forEach((club, index) => {
    for (const [id, season] of Object.entries(parseClubStats(club))) {
      const known = goalies[Number(id)]
      if (known) known.season = season
      // Dressed or not, so a goalie the plays name before the box score does still has a season
      else goalies[Number(id)] = { teamId: teams[index].id, starter: false, season }
    }
  })
  return { season: game.season, gameType: game.gameType, goalies }
}
