import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GameTimeline } from './game-timeline'
import { capturePlayEvent } from '@/lib/analytics'

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}))
vi.mock('@/lib/analytics', () => ({ capturePlayEvent: vi.fn(), captureFilterChanged: vi.fn(), captureSectionViewed: vi.fn() }))

const play = (eventId: number, typeDescKey: string) => ({
  eventId,
  typeDescKey,
  periodDescriptor: { number: 1, periodType: 'REG' },
  timeInPeriod: '01:00',
  timeRemaining: '19:00',
  details: {},
})
const game = { id: 7, gameDate: '2026-11-27', awayTeam: { id: 1, abbrev: 'SEA' }, homeTeam: { id: 2, abbrev: 'EDM' }, rosterSpots: [], plays: [play(1, 'goal'), play(2, 'penalty')] }
const card = (type: string) => document.querySelector(`[data-event-type="${type}"]`)

describe('opening a play link', () => {
  beforeEach(() => {
    window.localStorage.setItem('gameTimelinePreferences', JSON.stringify({ selectedEventTypes: ['goal'] }))
    Element.prototype.scrollIntoView = vi.fn()
  })
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    window.history.replaceState({}, '', '/')
  })

  it('shows and highlights the linked play even when filters hide its kind, once', () => {
    window.history.replaceState({}, '', '/?gameId=7&event=2')
    const view = render(<GameTimeline gameData={game} />)
    expect(card('penalty')).toHaveAttribute('data-linked', 'true')
    view.rerender(<GameTimeline gameData={{ ...game }} />)
    expect(capturePlayEvent).toHaveBeenCalledTimes(1)
    expect(capturePlayEvent).toHaveBeenCalledWith('play_link_opened', expect.objectContaining({ eventId: 2, eventType: 'penalty' }), { replay: false })
  })

  it('labels the shared play, dims the rest, and can show all', () => {
    window.localStorage.setItem('gameTimelinePreferences', JSON.stringify({ selectedEventTypes: [] }))
    window.history.replaceState({}, '', '/?gameId=7&event=2')
    render(<GameTimeline gameData={game} />)
    expect(screen.getByText('★ Shared with you')).toBeInTheDocument()
    expect(card('goal')).toHaveClass('opacity-40')
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }))
    expect(card('goal')).toBeNull()
    expect(card('penalty')).not.toHaveClass('opacity-40')
    expect(screen.queryByText('★ Shared with you')).toBeNull()
  })

  it('keeps the highlight for clicks on the play or its replay, and drops it for a click elsewhere', () => {
    window.history.replaceState({}, '', '/?gameId=7&event=1&replay=1')
    const goal = { ...game, plays: [{ ...play(1, 'goal'), details: { highlightClip: 9 } }, play(2, 'penalty')] }
    render(<GameTimeline gameData={goal} />)
    fireEvent.click(screen.getByRole('button', { name: 'Close video' }))
    fireEvent.click(card('goal') as Element)
    expect(screen.getByText('★ Shared with you')).toBeInTheDocument()
    fireEvent.click(document.body)
    expect(screen.queryByText('★ Shared with you')).toBeNull()
  })

  it('shows every period of the shared kind after leaving, without saving it', () => {
    window.history.replaceState({}, '', '/?gameId=7&event=2')
    const later = { ...play(3, 'penalty'), periodDescriptor: { number: 3, periodType: 'REG' } }
    render(<GameTimeline gameData={{ ...game, plays: [...game.plays, later] }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }))
    expect([...document.querySelectorAll('article')].map((a) => a.id)).toEqual(['play-2', 'play-3'])
    expect(window.localStorage.getItem('gameTimelinePreferences')).toBe(JSON.stringify({ selectedEventTypes: ['goal'] }))
  })

  it('opens the replay for a goal link that asks for it', () => {
    window.history.replaceState({}, '', '/?gameId=7&event=1&replay=1')
    const goal = { ...game, plays: [{ ...play(1, 'goal'), details: { highlightClip: 9 } }] }
    render(<GameTimeline gameData={goal} />)
    expect(screen.getByTitle(/Goal Highlight/).getAttribute('src')).toContain('videoId=9&autoplay=muted')
  })

  it('lets a filter choice take over', () => {
    window.history.replaceState({}, '', '/?gameId=7&event=2')
    render(<GameTimeline gameData={game} />)
    fireEvent.click(screen.getByRole('button', { name: 'All Periods' }))
    expect(card('penalty')).toBeNull()
  })

  it('ignores a link meant for another game', () => {
    window.history.replaceState({}, '', '/?gameId=8&event=2')
    render(<GameTimeline gameData={game} />)
    expect(card('penalty')).toBeNull()
    expect(capturePlayEvent).not.toHaveBeenCalled()
  })
})
