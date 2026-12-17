import { render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GoaliesInNet } from './goalies-in-net'
import { parseBoxscore, parseClubStats } from '@/lib/api/nhl-edge/server/goalie-stats'
import { goalsAgainstAverage, record, recordLabel, savePercentage, seasonLabel } from '@/lib/utils/goalie-stats'

vi.mock('next/image', () => ({ default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} /> }))

const spot = (playerId: number, teamId: number, last: string) => ({ playerId, teamId, firstName: { default: 'Test' }, lastName: { default: last } })
const teams = { awayTeam: { id: 1, abbrev: 'NYR' }, homeTeam: { id: 2, abbrev: 'PHI' } }
const rosterSpots = [spot(10, 1, 'Visitor'), spot(20, 2, 'Homer')]
const shot = (goalieInNetId: number) => ({ typeDescKey: 'shot-on-goal', timeInPeriod: '01:00', periodDescriptor: { number: 1, periodType: 'REG' }, details: { goalieInNetId } })
const row = (playerId: number, extra = {}) => ({ playerId, starter: true, toi: '60:00', saves: 23, shotsAgainst: 25, goalsAgainst: 2, ...extra })
const boxscore = (away: object, home: object) => ({ awayTeam: { id: 1 }, homeTeam: { id: 2 }, playerByGameStats: { awayTeam: { goalies: [away] }, homeTeam: { goalies: [home] } } })
const season = { gamesPlayed: 21, wins: 9, losses: 10, otLosses: 1, savePctg: 0.903162, goalsAgainstAvg: 2.664969, shutouts: 1 }

function serve(goalies: object) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(JSON.stringify(
    url.includes('goalie-stats') ? { season: 20262027, gameType: 2, goalies } : { shifts: [] }))))
}
const card = (team: string) => within(screen.getByRole('list', { name: `${team} goalies` }))
afterEach(() => vi.unstubAllGlobals())

describe('wording the numbers', () => {
  it('formats save percentage and average, with a dash for nothing', () => {
    expect([savePercentage(0.903162), savePercentage(1), savePercentage(0), savePercentage(undefined)]).toEqual(['.903', '1.000', '.000', '-'])
    expect([goalsAgainstAverage(2.664969), goalsAgainstAverage(undefined)]).toEqual(['2.66', '-'])
  })
  it('names the season by the kind of game', () => {
    expect([seasonLabel(20262027, 2), seasonLabel(20262027, 3), seasonLabel(20262027, 1), seasonLabel()]).toEqual(['2026-27 season', '2027 playoffs', '2026 preseason', 'Season'])
  })
})

describe('the record in each era', () => {
  const goalie = { wins: 16, losses: 30, otLosses: 2, ties: 6 }
  it('is called W-L-OTL now, W-L-T-OTL from 1999 to 2004, and W-L-T before', () => {
    expect([20262027, 20052006, 20032004, 19981999].map(recordLabel)).toEqual(['W-L-OTL', 'W-L-OTL', 'W-L-T-OTL', 'W-L-T'])
    expect(recordLabel()).toBe('W-L-OTL')
  })
  it('lists the same figures as its label', () => {
    expect([20262027, 20032004, 19981999].map((season) => record(goalie, season))).toEqual(['16-30-2', '16-30-6-2', '16-30-6'])
    expect(record({ wins: 1, losses: 2, otLosses: 3 }, 20032004)).toBe('1-2-0-3')
  })
  it('keeps the ties an old season sends', () => {
    expect(Object.values(parseClubStats({ goalies: [{ playerId: 1, ties: 6 }] }))[0].ties).toBe(6)
  })
})

describe('reading the NHL answers', () => {
  it('reads a goalies night from the box score, and skips a benched backup', () => {
    const found = parseBoxscore(boxscore(row(10, { decision: 'W' }), row(20, { starter: false, toi: '00:00' })))
    expect(found[10]).toMatchObject({ teamId: 1, starter: true, game: { saves: 23, shots: 25, goalsAgainst: 2, timeInNet: '60:00', decision: 'W' } })
    expect(found[20]).toBeUndefined()
    expect(parseBoxscore(null)).toEqual({})
  })
  it('leaves out rates a goalie has not earned yet', () => {
    const [only] = Object.values(parseClubStats({ goalies: [{ playerId: 1, shotsAgainst: 0, savePercentage: 0, timeOnIce: 0, goalsAgainstAverage: 0 }] }))
    expect(only.savePctg).toBeUndefined()
    expect(only.goalsAgainstAvg).toBeUndefined()
  })
})

describe('the goalie cards', () => {
  const game = { id: 1, ...teams, rosterSpots, plays: [shot(10), shot(20)], gameState: 'LIVE' }
  const gameStats = { saves: 23, shots: 25, goalsAgainst: 2, timeInNet: '41:12', decision: 'L' }

  it('shows this game and the season, without a decision while it is being played', async () => {
    serve({ 10: { teamId: 1, starter: true, game: gameStats, season } })
    render(<GoaliesInNet gameData={game} />)
    expect(await screen.findByText('41:12')).toBeInTheDocument()
    const nyr = card('NYR').getByRole('listitem')
    expect(nyr).toHaveTextContent('Shots25Saves23Goals2Save %.920In net41:12')
    expect(nyr).toHaveTextContent('41:12')
    expect(card('NYR').getByRole('heading', { name: '2026-27 season' })).toBeInTheDocument()
    expect(card('NYR').getByTitle('Games played').closest('div')).toHaveTextContent('21')
    expect(nyr).toHaveTextContent('9-10-1')
    expect(nyr).toHaveTextContent('2.66')
    expect(nyr).not.toHaveTextContent('Loss')
  })

  it('still names the goalies and counts their shots when there are no stats', () => {
    serve({})
    render(<GoaliesInNet gameData={game} />)
    expect(card('PHI').getByRole('listitem')).toHaveTextContent('Shots1Saves1Goals0Save %1.000')
    expect(screen.queryByText('In net')).not.toBeInTheDocument()
    expect(screen.queryByText('GAA')).not.toBeInTheDocument()
  })

  it('adds the decision, and a shutout, once it is final', async () => {
    serve({ 10: { teamId: 1, starter: true, game: { ...gameStats, saves: 25, goalsAgainst: 0, decision: 'W' } }, 20: { teamId: 2, starter: true, game: gameStats } })
    render(<GoaliesInNet gameData={{ ...game, gameState: 'OFF' }} />)
    expect(await screen.findByText('Win, shutout')).toBeInTheDocument()
    expect(card('PHI').getByRole('listitem')).toHaveTextContent('Loss')
  })

  it('shows the starters from the box score between puck drop and the first shot', async () => {
    serve({ 10: { teamId: 1, starter: true, game: { ...gameStats, saves: 0, shots: 0, goalsAgainst: 0 }, season } })
    render(<GoaliesInNet gameData={{ ...game, plays: [] }} />)
    await waitFor(() => expect(card('NYR').getByRole('listitem')).toHaveTextContent('Shots0Saves0Goals0Save %-'))
    expect(card('NYR').getByRole('listitem')).toHaveTextContent('Test Visitor')
  })

  it('shows who is in net from their ice time, as a live box score marks no starter', async () => {
    serve({ 10: { teamId: 1, starter: false, game: { ...gameStats, saves: 0, shots: 0, goalsAgainst: 0 }, season } })
    render(<GoaliesInNet gameData={{ ...game, plays: [] }} />)
    await waitFor(() => expect(card('NYR').getByRole('listitem')).toHaveTextContent('Shots0Saves0Goals0Save %-'))
  })

  const matchup = { id: 1, matchup: { goalieComparison: { contextSeason: 20262027, contextLabel: 'regular_season',
    awayTeam: { leaders: [{ playerId: 10, firstName: { default: 'Joel' }, lastName: { default: 'Hofer' }, record: '13-9-3', gaa: 2.4, savePctg: 0.918, shutouts: 3, gamesPlayed: 25 }] },
    homeTeam: { leaders: [] } } } }

  it("lists each team's goalies before the game", () => {
    serve({})
    render(<GoaliesInNet gameData={{ ...game, plays: [], rosterSpots: [], gameState: 'FUT' }} gameCenterData={matchup} />)
    expect(screen.getByText('Starters show once the NHL names them.')).toBeInTheDocument()
    expect(card('NYR').getByRole('listitem')).toHaveTextContent(/Joel Hofer.*13-9-3.*\.918.*2\.40/)
  })

  it('draws nothing from the matchup of a different game, or once a game is under way', () => {
    serve({})
    const { container, rerender } = render(<GoaliesInNet gameData={{ ...game, id: 2, plays: [], gameState: 'FUT' }} gameCenterData={matchup} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<GoaliesInNet gameData={{ ...game, plays: [] }} gameCenterData={matchup} />)
    expect(container).toBeEmptyDOMElement()
  })
})
