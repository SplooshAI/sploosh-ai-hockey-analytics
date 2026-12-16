// Who was in net, read from the goalie the feed names on every shot, miss, and goal
import type { GoalieShift } from '@/lib/api/nhl-edge/server/goalie-shifts'
import { formatScorebugLiveStatus } from './formatters'
import { excludeShootoutAttempts } from './shootout'

export interface GoalieTime {
  period: number
  time: string
  /** Set when only the first shot faced is known, not when the goalie came on */
  firstShot?: boolean
}

export interface GoalieLine {
  playerId: number
  name: string
  headshot?: string
  /** When a relief goalie came on; absent for the starter */
  cameIn?: GoalieTime
  /** When a goalie went back in after being replaced */
  returned: GoalieTime[]
  saves: number
  shotsAgainst: number
}

const ATTEMPTS = new Set(['shot-on-goal', 'goal', 'missed-shot'])

/**
 * Each team's goalies in the order they took the net. Shifts give the exact times. Without them a
 * change shows once the new goalie faces an attempt, and is marked as that first shot.
 */
export function goaliesInNet(gameData: any, shifts: GoalieShift[] = []): { away: GoalieLine[]; home: GoalieLine[] } {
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
      line = newLine(spot, sides[side].length ? { ...at, firstShot: true } : undefined)
      sides[side].push(line)
    } else if (inNet[side] !== id) {
      line.returned.push({ ...at, firstShot: true })
    }
    inNet[side] = id

    if (play.typeDescKey === 'shot-on-goal') line.saves += 1
    if (play.typeDescKey !== 'missed-shot') line.shotsAgainst += 1
  }

  return { away: withShifts(sides.away, gameData.awayTeam?.id, roster, shifts, gameData), home: withShifts(sides.home, gameData.homeTeam?.id, roster, shifts, gameData) }
}

function newLine(spot: any, cameIn?: GoalieTime): GoalieLine {
  return {
    playerId: spot.playerId,
    name: `${spot.firstName?.default ?? ''} ${spot.lastName?.default ?? ''}`.trim(),
    headshot: spot.headshot,
    cameIn,
    returned: [],
    saves: 0,
    shotsAgainst: 0,
  }
}

/** Reorders one team's goalies and replaces their times with the ones from their shifts */
function withShifts(lines: GoalieLine[], teamId: number, roster: Map<number, any>, shifts: GoalieShift[], gameData: any): GoalieLine[] {
  // A regular season's fifth period is the shootout
  const own = shifts
    .filter((shift) => roster.get(shift.playerId)?.teamId === teamId && !(gameData.gameType === 2 && shift.period > 4))
    .sort((a, b) => a.period - b.period || a.start.localeCompare(b.start))
  if (!own.length) return lines

  // A goalie pulled for an extra skater starts a new shift without a change
  const stints = own.filter((shift, index) => shift.playerId !== own[index - 1]?.playerId)
  const ordered: GoalieLine[] = []
  for (const stint of stints) {
    const at = { period: stint.period, time: stint.start }
    const seen = ordered.find((line) => line.playerId === stint.playerId)
    if (seen) seen.returned.push(at)
    else {
      const line = lines.find((goalie) => goalie.playerId === stint.playerId) ?? newLine(roster.get(stint.playerId))
      ordered.push({ ...line, cameIn: ordered.length ? at : undefined, returned: [] })
    }
  }
  // The shifts can trail a live game: keep anyone the plays already name
  return [...ordered, ...lines.filter((line) => !ordered.some((goalie) => goalie.playerId === line.playerId))]
}

/** What was left on the clock. Overtime is five minutes, except a full period in the playoffs */
export function timeLeft(period: number, elapsed: string, gameType?: number): string {
  const [minutes, seconds] = elapsed.split(':').map(Number)
  const length = period <= 3 || gameType === 3 ? 1200 : 300
  const left = Math.max(0, length - minutes * 60 - seconds)
  return `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`
}

/** The period and time remaining, worded as the sidebar words them */
export function goalieClock({ period, time }: GoalieTime, gameType?: number): string {
  return formatScorebugLiveStatus({
    periodDescriptor: { number: period, periodType: period > 3 ? 'OT' : 'REG' },
    clock: { timeRemaining: timeLeft(period, time, gameType) },
  })
}

export interface GoalieChange extends GoalieTime {
  teamId: number
  goalie: GoalieLine
  replaces: GoalieLine
}

/** Every change of goalie in a game, in order, for both teams */
export function goalieChanges(gameData: any, shifts: GoalieShift[] = []): GoalieChange[] {
  const sides = goaliesInNet(gameData, shifts)
  return (['away', 'home'] as const).flatMap((side) => {
    const teamId = gameData[`${side}Team`]?.id
    const [starter] = sides[side]
    let inNet = starter
    return sides[side]
      .flatMap((goalie) => [...(goalie.cameIn ? [goalie.cameIn] : []), ...goalie.returned].map((at) => ({ ...at, goalie })))
      .sort((a, b) => a.period - b.period || a.time.localeCompare(b.time))
      .map((change) => {
        const replaces = inNet
        inNet = change.goalie
        return { ...change, teamId, replaces }
      })
  })
}
