/**
 * When each goalie took the ice. The NHL's shift charts are asked first. They are missing for many
 * games, so the time on ice reports (one page for the visitors, one for the home team) are the backup.
 */
export interface GoalieShift {
  playerId: number
  period: number
  /** Time elapsed in the period, MM:SS */
  start: string
}

interface RosterGoalie {
  playerId: number
  sweaterNumber: number
  side: 'away' | 'home'
}

import { NHL_EDGE_ENDPOINTS } from '@/lib/api/nhl-edge/endpoints'
import { fetchSharedNHLEdge } from './shared'

const clock = (time: string) => time.padStart(5, '0')

export function parseShiftChart(data: any[], goalies: RosterGoalie[]): GoalieShift[] {
  const ids = new Set(goalies.map((goalie) => goalie.playerId))
  return data
    .filter((row) => ids.has(row.playerId) && row.duration)
    .map((row) => ({ playerId: row.playerId, period: row.period, start: clock(row.startTime) }))
}

/** Where one team's latest finished shift ended, from its report */
export function lastShiftEnd(html: string, goalies: RosterGoalie[]): { period: number; start: string } | undefined {
  const ends = html.split(/class="playerHeading[^"]*"[^>]*>/).slice(1).flatMap((block) => {
    if (!goalies.some((goalie) => goalie.sweaterNumber === parseInt(block, 10))) return []
    const rows = block.matchAll(/<td[^>]*>\d+<\/td>\s*<td[^>]*>(\d+|OT)<\/td>\s*<td[^>]*>\d{1,2}:\d{2} \/[^<]*<\/td>\s*<td[^>]*>(\d{1,2}:\d{2}) \//g)
    return [...rows].map(([, period, end]) => ({ period: period === 'OT' ? 4 : Number(period), start: clock(end) }))
  })
  return ends.sort((a, b) => a.period - b.period || a.start.localeCompare(b.start)).at(-1)
}

/** One team's report: a heading per player ("35 DACCORD, JOEY"), then a row per shift */
export function parseTimeOnIce(html: string, goalies: RosterGoalie[]): GoalieShift[] {
  return html.split(/class="playerHeading[^"]*"[^>]*>/).slice(1).flatMap((block) => {
    const goalie = goalies.find((candidate) => candidate.sweaterNumber === parseInt(block, 10))
    if (!goalie) return []
    // Shift number, period, "elapsed / remaining" start. The period totals further down do not match
    const rows = block.matchAll(/<td[^>]*>\d+<\/td>\s*<td[^>]*>(\d+|OT)<\/td>\s*<td[^>]*>(\d{1,2}:\d{2}) \//g)
    return [...rows].map(([, period, start]) => ({
      playerId: goalie.playerId,
      period: period === 'OT' ? 4 : Number(period),
      start: clock(start),
    }))
  })
}

async function read(url: string): Promise<string> {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) })
  return response.ok ? response.text() : ''
}

export async function fetchGoalieShifts(gameId: string, game: any): Promise<GoalieShift[]> {
  const goalies: RosterGoalie[] = (game.rosterSpots ?? [])
    .filter((spot: any) => spot.positionCode === 'G')
    .map((spot: any) => ({
      playerId: spot.playerId,
      sweaterNumber: spot.sweaterNumber,
      side: spot.teamId === game.awayTeam?.id ? 'away' : 'home',
    }))

  const chart = await read(`https://api.nhle.com/stats/rest/en/shiftcharts?cayenneExp=gameId=${gameId}`).catch(() => '')
  const shifts = chart ? parseShiftChart(JSON.parse(chart).data ?? [], goalies) : []
  const found = shifts.length ? shifts : (await Promise.all((['away', 'home'] as const).map(async (side) =>
    parseTimeOnIce(await report(gameId, side), goalies.filter((goalie) => goalie.side === side))))).flat()

  return [...found, ...await missedGoalies(gameId, goalies, found)]
}

function report(gameId: string, side: 'away' | 'home'): Promise<string> {
  const season = Number(gameId.slice(0, 4))
  const page = side === 'away' ? 'TV' : 'TH'
  return read(`https://www.nhl.com/scores/htmlreports/${season}${season + 1}/${page}${gameId.slice(4)}.HTM`).catch(() => '')
}

/**
 * The shift chart trails a game, live and just after the final. The box score names anyone who played,
 * and the reports give his shifts. Before they list him, his teammate's last finished shift shows when
 * the change was made.
 */
async function missedGoalies(gameId: string, goalies: RosterGoalie[], found: GoalieShift[]): Promise<GoalieShift[]> {
  const box = await fetchSharedNHLEdge<any>(NHL_EDGE_ENDPOINTS.boxscore(gameId)).catch(() => null)
  const added = await Promise.all((['away', 'home'] as const).map(async (side) => {
    const played = (box?.playerByGameStats?.[`${side}Team`]?.goalies ?? [])
      .filter((goalie: any) => goalie.toi && goalie.toi !== '00:00')
    const missing = played.filter((goalie: any) => !found.some((shift) => shift.playerId === goalie.playerId))
    if (!missing.length) return []
    const html = await report(gameId, side)
    const own = goalies.filter((goalie) => goalie.side === side)
    const listed = parseTimeOnIce(html, own.filter((goalie) => missing.some((other: any) => other.playerId === goalie.playerId)))
    if (listed.length) return listed
    // Only one change can be placed from where a teammate stopped
    if (played.length < 2 || missing.length !== 1) return []
    const end = lastShiftEnd(html, own.filter((goalie) => goalie.playerId !== missing[0].playerId))
    if (!end) return []
    const next = end.start === '20:00' ? { period: end.period + 1, start: '00:00' } : end
    return [{ playerId: missing[0].playerId, ...next }]
  }))
  return added.flat()
}
