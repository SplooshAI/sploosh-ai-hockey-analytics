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

const clock = (time: string) => time.padStart(5, '0')

export function parseShiftChart(data: any[], goalies: RosterGoalie[]): GoalieShift[] {
  const ids = new Set(goalies.map((goalie) => goalie.playerId))
  return data
    .filter((row) => ids.has(row.playerId) && row.duration)
    .map((row) => ({ playerId: row.playerId, period: row.period, start: clock(row.startTime) }))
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
  if (shifts.length) return shifts

  const season = Number(gameId.slice(0, 4))
  const pages = await Promise.all((['away', 'home'] as const).map(async (side) => {
    const page = side === 'away' ? 'TV' : 'TH'
    const html = await read(`https://www.nhl.com/scores/htmlreports/${season}${season + 1}/${page}${gameId.slice(4)}.HTM`).catch(() => '')
    return parseTimeOnIce(html, goalies.filter((goalie) => goalie.side === side))
  }))
  return pages.flat()
}
