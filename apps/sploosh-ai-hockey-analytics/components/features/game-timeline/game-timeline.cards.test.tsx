import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GameTimeline } from './game-timeline'

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}))

const player = (playerId: number, last: string) => ({ playerId, firstName: { default: 'Test' }, lastName: { default: last } })
const play = (eventId: number, typeDescKey: string, details: object, extra: object = {}) => ({
  eventId,
  typeDescKey,
  periodDescriptor: { number: 1, periodType: 'REG' },
  timeInPeriod: `0${eventId}:00`,
  timeRemaining: `1${eventId}:00`,
  situationCode: '1551',
  homeTeamDefendingSide: 'left',
  details,
  ...extra,
})

const game = {
  id: 1,
  gameDate: '2026-11-27',
  awayTeam: { id: 1, abbrev: 'SEA' },
  homeTeam: { id: 2, abbrev: 'EDM' },
  rosterSpots: [player(10, 'Scorer'), player(11, 'Helper'), player(20, 'Offender'), player(21, 'Victim'), player(30, 'Goalie')],
  plays: [
    play(1, 'goal', { eventOwnerTeamId: 1, scoringPlayerId: 10, goalieInNetId: 30, assist1PlayerId: 11, awayScore: 1, homeScore: 0, xCoord: -85, yCoord: -6, shotType: 'slap', highlightClip: 99 }),
    play(2, 'penalty', { eventOwnerTeamId: 2, committedByPlayerId: 20, drawnByPlayerId: 21, descKey: 'cross-checking', duration: 2, xCoord: -4, yCoord: -40 }),
  ],
}

const card = (type: string) => within(document.querySelector(`[data-event-type="${type}"]`) as HTMLElement)

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('gameTimelinePreferences', JSON.stringify({ selectedEventTypes: [] }))
})

describe('GameTimeline event cards', () => {
  it('shows a goal with its scorebug, rink view, shot facts and replay', () => {
    render(<GameTimeline gameData={game} />)
    const goal = card('goal')
    expect(goal.getByText('Test Scorer')).toBeInTheDocument()
    expect(within(goal.getByRole('list', { name: 'Assists' })).getByRole('listitem')).toHaveTextContent('1st assist: Test Helper')
    expect(goal.getByText('Slap shot')).toBeInTheDocument()
    expect(goal.getByRole('group').getAttribute('aria-label')).toMatch(/^SEA 1 \(1 SOG\), EDM 0 \(0 SOG\), .+, 11:00 remaining$/)
    expect(goal.getByRole('img', { name: 'Crease view, 7 feet from the net' })).toHaveAttribute('data-zoom', 'crease')
    fireEvent.click(goal.getByRole('button', { name: 'Watch the replay' }))
    expect(screen.getByTitle('Test Scorer Goal Highlight')).toBeInTheDocument()
  })

  it('shows the goalie beaten, angle and skaters, as the shot chart does', () => {
    render(<GameTimeline gameData={game} />)
    const goal = card('goal')
    expect(goal.getByText('Test Goalie').parentElement).toHaveTextContent('Goalie beaten: Test Goalie')
    const stats = goal.getAllByRole('term').map((term) => `${term.textContent} ${term.nextElementSibling?.textContent}`)
    expect(stats).toEqual(['Distance 7 ft', 'Angle 56.3°', 'Skaters 5v5', 'Elapsed 01:00'])
  })

  it('shows a penalty in the same style, with the score at that moment', () => {
    render(<GameTimeline gameData={game} />)
    const penalty = card('penalty')
    expect(penalty.getByText('Test Offender')).toBeInTheDocument()
    expect(penalty.getByText('Cross checking')).toBeInTheDocument()
    expect(penalty.getByText('Drawn by Test Victim')).toBeInTheDocument()
    expect(penalty.getByText('2 min')).toBeInTheDocument()
    expect(penalty.getByRole('group').getAttribute('aria-label')).toMatch(/^SEA 1 \(1 SOG\), EDM 0 \(0 SOG\), /)
    expect(penalty.getByRole('img')).toHaveAttribute('data-zoom', 'neutral')
    expect(penalty.queryByRole('button', { name: 'Watch the replay' })).toBeNull()
  })

  it('centers the score on a narrow card and keeps it far right on a wide one', () => {
    render(<GameTimeline gameData={game as never} />)

    for (const type of ['goal', 'penalty']) {
      const score = card(type).getByTestId('event-score')
      expect(score).toHaveClass('justify-center', '@lg:ml-auto')
      expect(score.closest('article')).toHaveClass('@container')
    }
  })

  it('sizes a zoomed rink to its own shape so it sits centered', () => {
    render(<GameTimeline gameData={game as never} />)

    expect(card('goal').getByRole('img', { name: /Crease view/ }).style.width).toBe('min(100%, 10rem)')
  })
})

describe('GameTimeline goals waiting on video', () => {
  const noClip = { ...game, plays: [play(1, 'goal', { eventOwnerTeamId: 1, scoringPlayerId: 10, awayScore: 1, homeScore: 0, xCoord: -85, yCoord: -6 })] }

  it('says the replay is coming while the game is on', () => {
    render(<GameTimeline gameData={{ ...noClip, gameState: 'LIVE' }} />)
    expect(card('goal').getByTestId('replay-pending')).toHaveTextContent('Replay coming soon from the NHL')
    expect(card('goal').queryByRole('button', { name: 'Watch the replay' })).toBeNull()
  })

  it('promises nothing for an old game, or a goal that already has its video', () => {
    const { unmount } = render(<GameTimeline gameData={{ ...noClip, gameState: 'OFF', startTimeUTC: '1936-03-24T00:00:00Z' }} />)
    expect(screen.queryByTestId('replay-pending')).toBeNull()
    unmount()
    render(<GameTimeline gameData={{ ...game, gameState: 'LIVE' }} />)
    expect(screen.queryByTestId('replay-pending')).toBeNull()
  })
})
