// How the goalie cards word their numbers

export interface GameStats {
  saves: number
  shots: number
  goalsAgainst: number
  timeInNet: string
  /** W, L or O (overtime loss), once the game has one */
  decision?: string
}

export interface SeasonStats {
  gamesPlayed: number
  wins: number
  losses: number
  otLosses: number
  /** Only sent for seasons that had them */
  ties?: number
  savePctg?: number
  goalsAgainstAvg?: number
  shutouts: number
}

export interface GoalieStats {
  teamId: number
  starter: boolean
  game?: GameStats
  season?: SeasonStats
}

export interface GoalieStatsAnswer {
  season?: number
  gameType?: number
  goalies: Record<number, GoalieStats>
}

const DASH = '-'

/** .917, or 1.000. A dash when there is nothing to divide */
export function savePercentage(value?: number): string {
  if (value === undefined || !Number.isFinite(value)) return DASH
  return value.toFixed(3).replace(/^0/, '')
}

export function goalsAgainstAverage(value?: number): string {
  return value === undefined || !Number.isFinite(value) ? DASH : value.toFixed(2)
}

/** Ties ended with the 2004-05 lockout, and overtime losses began in 1999-2000 */
function era(season?: number) {
  return { ties: season !== undefined && season < 20052006, otLosses: season === undefined || season >= 19992000 }
}

/** What the record is called in a season: W-L-OTL now, W-L-T-OTL in 1999-2004, W-L-T before that */
export function recordLabel(season?: number): string {
  const { ties, otLosses } = era(season)
  return `W-L${ties ? '-T' : ''}${otLosses ? '-OTL' : ''}`
}

export function recordSpoken(season?: number): string {
  const { ties, otLosses } = era(season)
  return `Wins, losses${ties ? ', ties' : ''}${otLosses ? ', overtime losses' : ''}`
}

export function record({ wins, losses, otLosses, ties = 0 }: { wins: number; losses: number; otLosses: number; ties?: number }, season?: number): string {
  const era_ = era(season)
  return [wins, losses, ...(era_.ties ? [ties] : []), ...(era_.otLosses ? [otLosses] : [])].join('-')
}

/** "2026-27 season", "2027 playoffs" or "2026 preseason" */
export function seasonLabel(season?: number, gameType?: number): string {
  if (!season) return 'Season'
  const start = Math.floor(season / 10000)
  const end = season % 10000
  if (gameType === 3) return `${end} playoffs`
  if (gameType === 1) return `${start} preseason`
  return `${start}-${String(end).slice(2)} season`
}

const DECISIONS: Record<string, string> = { W: 'Win', L: 'Loss', O: 'Overtime loss' }

export function decisionLabel(decision?: string): string | undefined {
  return decision ? DECISIONS[decision] : undefined
}
