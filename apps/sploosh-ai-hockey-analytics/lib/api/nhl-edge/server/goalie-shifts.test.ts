import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchGoalieShifts, parseTimeOnIce } from './goalie-shifts'
import { clearNHLCache } from './shared'

const game = {
  awayTeam: { id: 1 },
  homeTeam: { id: 2 },
  rosterSpots: [
    { playerId: 10, teamId: 1, sweaterNumber: 35, positionCode: 'G' },
    { playerId: 20, teamId: 2, sweaterNumber: 35, positionCode: 'G' },
  ],
}
const row = (n: number, period: string, start: string) =>
  `<tr><td class="a">${n}</td>\n<td class="a">${period}</td>\n<td class="a">${start} / 20:00</td><td>9:54 / 10:06</td></tr>`
const report = `<td class="playerHeading + border" colspan="8">35 DACCORD, JOEY</td>${row(1, '3', '0:00')}${row(2, 'OT', '1:05')}
<td>3</td><td>2</td><td>09:41</td><td class="playerHeading + border">41 EVANS, RYKER</td>${row(1, '1', '0:00')}`

afterEach(() => {
  vi.unstubAllGlobals()
  clearNHLCache()
})

describe('goalie shifts', () => {
  it('reads only goalies and only shift rows from a time on ice report', () => {
    expect(parseTimeOnIce(report, [{ playerId: 10, sweaterNumber: 35, side: 'away' }])).toEqual([
      { playerId: 10, period: 3, start: '00:00' },
      { playerId: 10, period: 4, start: '01:05' },
    ])
  })

  it('adds a goalie who just came on in a live game, from where his teammate stopped', async () => {
    const live = { ...game, gameState: 'LIVE', rosterSpots: [...game.rosterSpots, { playerId: 21, teamId: 2, sweaterNumber: 29, positionCode: 'G' }] }
    const home = `<td class="playerHeading + border">35 SAROS, JUUSE</td><tr><td>3</td>\n<td>3</td>\n<td>0:00 / 20:00</td>\n<td>9:50 / 10:10</td></tr>`
    const box = { playerByGameStats: { homeTeam: { goalies: [{ playerId: 20, toi: '49:50' }, { playerId: 21, toi: '01:58' }] } } }
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(
      url.includes('shiftcharts') ? JSON.stringify({ data: [{ playerId: 20, period: 1, startTime: '00:00', duration: '20:00' }] })
        : url.includes('boxscore') ? JSON.stringify(box) : home)))
    expect((await fetchGoalieShifts('2026020543', live)).at(-1)).toEqual({ playerId: 21, period: 3, start: '09:50' })
  })

  it('takes a finished game’s missing goalie from his own report rows', async () => {
    const box = { playerByGameStats: { awayTeam: { goalies: [{ playerId: 10, toi: '40:00' }] } } }
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(
      url.includes('shiftcharts') ? JSON.stringify({ data: [{ playerId: 20, period: 1, startTime: '00:00', duration: '20:00' }] })
        : url.includes('boxscore') ? JSON.stringify(box) : report)))
    expect(await fetchGoalieShifts('2026020001', { ...game, gameState: 'OFF' })).toContainEqual({ playerId: 10, period: 3, start: '00:00' })
  })

  it('uses the shift chart when it has the game', async () => {
    const send = vi.fn(async (url: string) => new Response(url.includes('boxscore') ? '{}'
      : JSON.stringify({ data: [{ playerId: 10, period: 1, startTime: '06:10', duration: '1:00' }] })))
    vi.stubGlobal('fetch', send)
    expect(await fetchGoalieShifts('2019020951', game)).toEqual([{ playerId: 10, period: 1, start: '06:10' }])
    // The chart and the box score, no reports
    expect(send).toHaveBeenCalledTimes(2)
  })

  it('falls back to both reports when the chart is empty', async () => {
    const send = vi.fn(async (url: string) => new Response(url.includes('shiftcharts') ? '{"data":[]}' : report))
    vi.stubGlobal('fetch', send)
    const shifts = await fetchGoalieShifts('2026020414', game)
    expect(shifts.map((shift) => shift.playerId)).toEqual([10, 10, 20, 20])
    expect(send.mock.calls[1][0]).toBe('https://www.nhl.com/scores/htmlreports/20262027/TV020414.HTM')
  })
})
