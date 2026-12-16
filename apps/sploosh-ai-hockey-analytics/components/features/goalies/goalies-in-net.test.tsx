import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { GoaliesInNet } from './goalies-in-net'

vi.mock('next/image', () => ({ default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} /> }))

const goalie = (playerId: number, teamId: number, last: string) => ({ playerId, teamId, firstName: { default: 'Test' }, lastName: { default: last } })
const shot = (typeDescKey: string, goalieInNetId: number, timeInPeriod: string, periodType = 'REG') => ({
  typeDescKey,
  timeInPeriod,
  periodDescriptor: { number: 1, periodType },
  details: { goalieInNetId },
})

const game = {
  id: 1,
  awayTeam: { id: 1, abbrev: 'CAR' },
  homeTeam: { id: 2, abbrev: 'TOR' },
  rosterSpots: [goalie(10, 1, 'Starter'), goalie(11, 1, 'Relief'), goalie(20, 2, 'Other')],
  plays: [
    shot('shot-on-goal', 10, '01:00'),
    shot('shot-on-goal', 20, '02:00'),
    shot('goal', 10, '03:00'),
    shot('missed-shot', 11, '07:52'),
    shot('shot-on-goal', 11, '08:00'),
    shot('shot-on-goal', 10, '12:00'),
  ],
}

describe('GoaliesInNet', () => {
  it('lists the starter, then the relief goalie, with saves and returns', () => {
    render(<GoaliesInNet gameData={game} />)
    const [starter, relief] = within(screen.getByRole('list', { name: 'CAR goalies' })).getAllByRole('listitem')
    expect(starter).toHaveTextContent('Test Starter')
    expect(starter).toHaveTextContent(/Starter, back in .+ 12:00/)
    expect(starter).toHaveTextContent('2 of 3 saved')
    expect(relief).toHaveTextContent(/In relief, .+ 07:52/)
    expect(relief).toHaveTextContent('1 of 1 saved')
    expect(within(screen.getByRole('list', { name: 'TOR goalies' })).getAllByRole('listitem')).toHaveLength(1)
  })

  it('draws nothing before anyone has faced a shot', () => {
    const { container } = render(<GoaliesInNet gameData={{ ...game, plays: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
