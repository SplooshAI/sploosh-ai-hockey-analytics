import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GameTimeline } from './game-timeline'

vi.mock('next/image', () => ({ default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} /> }))

const goalie = (playerId: number, teamId: number, last: string) => ({ playerId, teamId, positionCode: 'G', firstName: { default: 'Test' }, lastName: { default: last } })
const play = (eventId: number, typeDescKey: string, timeInPeriod: string, details: object) => ({
  eventId, typeDescKey, timeInPeriod, timeRemaining: '10:00', periodDescriptor: { number: 1, periodType: 'REG' }, details,
})
const game = {
  id: 77,
  gameType: 2,
  awayTeam: { id: 1, abbrev: 'CAR' },
  homeTeam: { id: 2, abbrev: 'TOR' },
  rosterSpots: [goalie(10, 1, 'Starter'), goalie(11, 1, 'Relief')],
  plays: [
    play(1, 'goal', '05:00', { goalieInNetId: 10, eventOwnerTeamId: 2, homeScore: 1, awayScore: 0 }),
    play(2, 'shot-on-goal', '08:00', { goalieInNetId: 11, eventOwnerTeamId: 2 }),
  ],
}

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('GameTimeline goalie changes', () => {
  it('adds a card at the time of the change, with the score as it stood', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      shifts: [{ playerId: 10, period: 1, start: '00:00' }, { playerId: 11, period: 1, start: '06:10' }],
    }))))
    render(<GameTimeline gameData={game} />)
    const elapsed = await screen.findByText('06:10 elapsed')
    const card = within(elapsed.closest('article')!)
    expect(card.getByText('Goalie change · CAR')).toBeInTheDocument()
    expect(card.getByText('Test Relief')).toBeInTheDocument()
    expect(card.getByText('Replaces Test Starter')).toBeInTheDocument()
    expect(card.getByRole('group').getAttribute('aria-label')).toMatch(/TOR 1.*13:50 remaining/)
    expect(card.queryByRole('button', { name: /share/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Goalie Changes \(1\)/ })).toBeInTheDocument()
  })
})
