import { describe, expect, it } from 'vitest'
import { getShareGameId, getShareGameStatus, getShareShots, type ShareGame } from './game-share-card'

const game = {
  gameState: 'LIVE',
  periodDescriptor: { number: 2, periodType: 'REG', maxRegulationPeriods: 3 },
  clock: { inIntermission: false, timeRemaining: '05:16' },
  startTimeUTC: '2026-11-29T03:00:00Z',
  awayTeam: { id: 1, abbrev: 'SEA' },
  homeTeam: { id: 2, abbrev: 'EDM' },
  plays: [
    { typeDescKey: 'goal', details: { xCoord: 80, yCoord: 12, eventOwnerTeamId: 1 } },
    { typeDescKey: 'shot-on-goal', details: { xCoord: -75, yCoord: -5, eventOwnerTeamId: 2 } },
    { typeDescKey: 'hit', details: { xCoord: 75, yCoord: 0, eventOwnerTeamId: 1 } },
    { typeDescKey: 'goal', details: { eventOwnerTeamId: 2 } },
  ],
} satisfies ShareGame

describe('game share cards', () => {
  it('accepts a single ten-digit game ID', () => {
    expect(getShareGameId('2026020309')).toBe('2026020309')
    expect(getShareGameId(['2026020309', '2026020308'])).toBeNull()
    expect(getShareGameId('2026020309/landing')).toBeNull()
  })

  it('labels live, intermission, final and scheduled games', () => {
    expect(getShareGameStatus(game)).toBe('2nd Period - 05:16')
    expect(getShareGameStatus({ ...game, clock: { ...game.clock, inIntermission: true } })).toBe('2nd INT - 05:16')
    expect(getShareGameStatus({ ...game, gameState: 'OFF', periodDescriptor: { ...game.periodDescriptor, periodType: 'SO' } })).toBe('Final (SO)')
    const overtime = { ...game.periodDescriptor, number: 5, periodType: 'OT' as const }
    expect(getShareGameStatus({ ...game, periodDescriptor: overtime })).toBe('2OT - 05:16')
    expect(getShareGameStatus({ ...game, gameState: 'OVER', periodDescriptor: overtime })).toBe('Final (2OT)')
    expect(getShareGameStatus({ ...game, gameState: 'OVER', periodDescriptor: { number: 5, periodType: 'SO', maxRegulationPeriods: 3 } })).toBe('Final (SO)')
    expect(getShareGameStatus({ ...game, gameState: 'FUT' })).toContain('10:00 PM EST')
  })

  it('plots shots on goal and goals with valid coordinates and team attribution', () => {
    expect(getShareShots(game)).toEqual([
      { x: 80, y: 12, side: 'away', goal: true },
      { x: -75, y: -5, side: 'home', goal: false },
    ])
  })
})
