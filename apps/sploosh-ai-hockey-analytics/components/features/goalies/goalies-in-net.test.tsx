import { render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GoaliesInNet } from './goalies-in-net'
import { timeLeft } from '@/lib/utils/goalies'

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

const serve = (shifts: unknown[]) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ shifts }))))
beforeEach(() => serve([]))
afterEach(() => vi.unstubAllGlobals())

describe('timeLeft', () => {
  it('knows how long each period is', () => {
    expect(timeLeft(3, '05:59')).toBe('14:01')
    expect(timeLeft(4, '01:05', 2)).toBe('03:55')
    expect(timeLeft(4, '01:05', 3)).toBe('18:55')
  })
})

describe('GoaliesInNet', () => {
  it('shows exact change times once the shifts arrive', async () => {
    serve([
      { playerId: 10, period: 1, start: '00:00' },
      { playerId: 11, period: 1, start: '06:10' },
      { playerId: 10, period: 2, start: '00:00' },
    ])
    render(<GoaliesInNet gameData={game} />)
    expect(await screen.findByText(/In relief: 1st Period - 13:50/)).toBeInTheDocument()
    expect(screen.getByText('06:10 elapsed')).toBeInTheDocument()
    expect(screen.getByText(/Back in: 2nd Period - 20:00/)).toBeInTheDocument()
  })

  it('lists the starter, then the relief goalie, with their shots and returns', () => {
    render(<GoaliesInNet gameData={game} />)
    const [starter, relief] = within(screen.getByRole('list', { name: 'CAR goalies' })).getAllByRole('listitem')
    expect(starter).toHaveTextContent('Test Starter')
    expect(starter).toHaveTextContent(/Starter.*Back in, first shot: 1st Period - 08:00.*12:00 elapsed/)
    expect(starter).toHaveTextContent('Shots3Saves2Goals1Save %.667')
    expect(relief).toHaveTextContent(/In relief, first shot: 1st Period - 12:08.*07:52 elapsed/)
    expect(relief).toHaveTextContent('Shots1Saves1Goals0Save %1.000')
    expect(within(screen.getByRole('list', { name: 'TOR goalies' })).getAllByRole('listitem')).toHaveLength(1)
  })

  it('draws nothing before anyone has faced a shot', () => {
    const { container } = render(<GoaliesInNet gameData={{ ...game, plays: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
