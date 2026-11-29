import { describe, expect, it } from 'vitest'
import { goalTags, rinkSpot, runningScores, zoomForDistance } from './event-view'

const goal = (situationCode: string, periodType = 'REG') => ({
  eventId: 1,
  typeDescKey: 'goal',
  situationCode,
  periodDescriptor: { number: 2, periodType },
})
const labels = (code: string, away: boolean, periodType?: string) => goalTags(goal(code, periodType), away).map((t) => t.label)

describe('goalTags', () => {
  it.each([
    ['1551', true, []],
    ['1451', true, ['Shorthanded']],
    ['1451', false, ['Power play']],
    ['1541', true, ['Power play']],
    ['0651', false, ['Empty net']],
    ['0651', true, ['Extra attacker']],
    ['1560', true, ['Empty net']],
    ['1010', true, ['Penalty shot']],
    ['0101', false, ['Penalty shot']],
    ['', true, []],
  ])('reads %s for the away team being the scorer: %s', (code, away, expected) => {
    expect(labels(code, away)).toEqual(expected)
  })

  it('marks overtime, and a shootout on its own', () => {
    expect(labels('1431', true, 'OT')).toEqual(['Power play', 'Overtime'])
    expect(labels('1010', true, 'SO')).toEqual(['Shootout'])
  })
})

describe('runningScores', () => {
  it('carries the score forward and leaves a shootout tied', () => {
    const scores = runningScores([
      { eventId: 1 },
      { eventId: 2, details: { awayScore: 1, homeScore: 0 } },
      { eventId: 3 },
      { eventId: 4, periodDescriptor: { periodType: 'SO' }, details: { awayScore: 2, homeScore: 0 } },
    ])
    expect([1, 2, 3, 4].map((id) => scores.get(id))).toEqual([
      { away: 0, home: 0 },
      { away: 1, home: 0 },
      { away: 1, home: 0 },
      { away: 1, home: 0 },
    ])
  })
})

describe('zoomForDistance', () => {
  it.each([
    [0, 'crease'],
    [9, 'crease'],
    [10, 'net-front'],
    [19, 'net-front'],
    [20, 'zone'],
    [60, 'zone'],
    [61, 'full'],
  ])('shows %s ft as %s', (feet, zoom) => {
    expect(zoomForDistance(feet)).toBe(zoom)
  })
})

describe('rinkSpot', () => {
  const shot = (xCoord: number, yCoord: number, homeTeamDefendingSide?: string) => ({
    eventId: 1,
    typeDescKey: 'goal',
    homeTeamDefendingSide,
    details: { xCoord, yCoord },
  })

  it('turns a shot at the right net onto the left one', () => {
    expect(rinkSpot(shot(85, 6, 'left'), true)).toMatchObject({ x: -85, y: 6, distance: 7, zoom: 'crease' })
  })

  it("keeps a shot from the shooter's own end long", () => {
    // Home defends left and shoots right from deep in its own end
    expect(rinkSpot(shot(-60, 0, 'left'), true)).toMatchObject({ x: 60, zoom: 'full', distance: 149 })
  })

  it('uses the nearer net when the feed does not say which side is defended', () => {
    expect(rinkSpot(shot(-85, -6), false)).toMatchObject({ x: -85, y: 6, zoom: 'crease' })
  })

  it('marks other plays where they happened, on the full rink', () => {
    expect(rinkSpot({ eventId: 1, typeDescKey: 'hit', details: { xCoord: -4, yCoord: -40 } }, true)).toEqual({ x: -4, y: 40, zoom: 'full' })
  })

  it.each([
    [-97, 'D', 'left-end', 'Defensive zone'],
    [-26, 'O', 'left-end', 'Offensive zone'],
    [-25, 'N', 'neutral', 'Neutral zone'],
    [25, 'N', 'neutral', 'Neutral zone'],
    [26, 'O', 'right-end', 'Offensive zone'],
    [99, undefined, 'right-end', undefined],
  ])('zooms a penalty at x %i to its zone', (xCoord, zoneCode, zoom, area) => {
    const play = { eventId: 1, typeDescKey: 'penalty', details: { xCoord, yCoord: 8, zoneCode } }
    expect(rinkSpot(play, true)).toEqual({ x: xCoord, y: -8, zoom, area })
  })

  it('has nothing to mark without coordinates', () => {
    expect(rinkSpot({ eventId: 1, typeDescKey: 'stoppage' }, true)).toBeUndefined()
  })
})
