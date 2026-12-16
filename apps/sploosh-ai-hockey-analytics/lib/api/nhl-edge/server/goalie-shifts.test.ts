import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchGoalieShifts, parseTimeOnIce } from './goalie-shifts'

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

afterEach(() => vi.unstubAllGlobals())

describe('goalie shifts', () => {
  it('reads only goalies and only shift rows from a time on ice report', () => {
    expect(parseTimeOnIce(report, [{ playerId: 10, sweaterNumber: 35, side: 'away' }])).toEqual([
      { playerId: 10, period: 3, start: '00:00' },
      { playerId: 10, period: 4, start: '01:05' },
    ])
  })

  it('uses the shift chart when it has the game', async () => {
    const send = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [{ playerId: 10, period: 1, startTime: '06:10', duration: '1:00' }] })))
    vi.stubGlobal('fetch', send)
    expect(await fetchGoalieShifts('2019020951', game)).toEqual([{ playerId: 10, period: 1, start: '06:10' }])
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('falls back to both reports when the chart is empty', async () => {
    const send = vi.fn(async (url: string) => new Response(url.includes('shiftcharts') ? '{"data":[]}' : report))
    vi.stubGlobal('fetch', send)
    const shifts = await fetchGoalieShifts('2026020414', game)
    expect(shifts.map((shift) => shift.playerId)).toEqual([10, 10, 20, 20])
    expect(send.mock.calls[1][0]).toBe('https://www.nhl.com/scores/htmlreports/20262027/TV020414.HTM')
  })
})
