// Who was in net, read from the goalie the feed names on every shot, miss, and goal
import { excludeShootoutAttempts } from './shootout'

export interface GoalieTime {
  period: number
  time: string
}

export interface GoalieLine {
  playerId: number
  name: string
  headshot?: string
  /** When a relief goalie first faced an attempt; absent for the starter */
  cameIn?: GoalieTime
  /** When a goalie went back in after being replaced */
  returned: GoalieTime[]
  saves: number
  shotsAgainst: number
}

const ATTEMPTS = new Set(['shot-on-goal', 'goal', 'missed-shot'])

/** Each team's goalies in the order they took the net. A change shows once the new goalie faces an attempt */
export function goaliesInNet(gameData: any): { away: GoalieLine[]; home: GoalieLine[] } {
  const roster = new Map<number, any>((gameData?.rosterSpots ?? []).map((spot: any) => [spot.playerId, spot]))
  const sides = { away: [] as GoalieLine[], home: [] as GoalieLine[] }
  const inNet: { away?: number; home?: number } = {}

  for (const play of excludeShootoutAttempts(gameData).plays ?? []) {
    const id: number | undefined = play.details?.goalieInNetId
    if (!id || !ATTEMPTS.has(play.typeDescKey)) continue
    const spot = roster.get(id)
    const side = spot?.teamId === gameData.awayTeam?.id ? 'away' : spot?.teamId === gameData.homeTeam?.id ? 'home' : undefined
    if (!side) continue

    const at = { period: play.periodDescriptor?.number ?? 1, time: play.timeInPeriod }
    let line = sides[side].find((goalie) => goalie.playerId === id)
    if (!line) {
      line = {
        playerId: id,
        name: `${spot.firstName?.default ?? ''} ${spot.lastName?.default ?? ''}`.trim(),
        headshot: spot.headshot,
        cameIn: sides[side].length ? at : undefined,
        returned: [],
        saves: 0,
        shotsAgainst: 0,
      }
      sides[side].push(line)
    } else if (inNet[side] !== id) {
      line.returned.push(at)
    }
    inNet[side] = id

    if (play.typeDescKey === 'shot-on-goal') line.saves += 1
    if (play.typeDescKey !== 'missed-shot') line.shotsAgainst += 1
  }
  return sides
}
