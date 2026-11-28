import { describe, expect, it } from 'vitest'
import { getSharePlayId, longDate, playSummary, teamFullName } from './play-share'

const player = (playerId: number, last: string) => ({ playerId, firstName: { default: 'Test' }, lastName: { default: last } })
const game = {
  awayTeam: { id: 1, abbrev: 'SEA' },
  homeTeam: { id: 2, abbrev: 'EDM' },
  rosterSpots: [player(10, 'Scorer'), player(20, 'Offender')],
  plays: [
    { eventId: 1, typeDescKey: 'goal', timeRemaining: '11:00', periodDescriptor: { number: 1 }, details: { eventOwnerTeamId: 1, scoringPlayerId: 10, awayScore: 1, homeScore: 0, highlightClip: 9, xCoord: -85, yCoord: -6 } },
    { eventId: 2, typeDescKey: 'penalty', timeRemaining: '09:00', periodDescriptor: { number: 2 }, details: { eventOwnerTeamId: 2, committedByPlayerId: 20, descKey: 'interference-goalkeeper', duration: 2 } },
  ],
}

describe('play summary', () => {
  it('describes a goal with its replay', () => {
    expect(playSummary(game, 1)).toMatchObject({ headline: 'SEA goal by Test Scorer', score: { away: 1, home: 0 }, period: '1st', clock: '11:00', replay: true, side: 'away' })
  })

  it('describes a penalty with the score at that moment and no replay', () => {
    expect(playSummary(game, 2)).toMatchObject({ headline: 'EDM penalty by Test Offender', tags: ['2 min'], score: { away: 1, home: 0 }, replay: false, lines: ['Goaltender interference'] })
  })

  it('says a goaltender was run into, not that they drew the penalty', () => {
    const hit = { ...game.plays[1], details: { ...game.plays[1].details, drawnByPlayerId: 10 } }
    expect(playSummary({ ...game, plays: [hit] }, 2)?.lines).toEqual(['Goaltender interference', 'On Test Scorer'])
  })

  it('names teams and dates in full', () => {
    expect(teamFullName({ id: 1, abbrev: 'SEA', placeName: { default: 'Seattle' }, commonName: { default: 'Kraken' } })).toBe('Seattle Kraken')
    expect(teamFullName({ id: 1, abbrev: 'SEA' })).toBe('SEA')
    expect(longDate('2026-11-27')).toBe('Friday, November 27, 2026')
    expect(longDate('soon')).toBeUndefined()
  })

  it('knows nothing about a missing play or a bad ID', () => {
    expect(playSummary(game, 99)).toBeNull()
    expect(['0', '-1', '1.5', 'abc', ''].map(getSharePlayId)).toEqual([null, null, null, null, null])
    expect(getSharePlayId('179')).toBe(179)
  })
})
