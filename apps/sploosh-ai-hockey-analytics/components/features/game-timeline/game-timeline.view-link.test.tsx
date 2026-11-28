import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GameTimeline } from './game-timeline'

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}))

const play = (eventId: number, typeDescKey: string, period: number) => ({
  eventId, typeDescKey, periodDescriptor: { number: period, periodType: 'REG' }, timeInPeriod: '01:00', timeRemaining: '19:00', details: {},
})
const game = { id: 7, gameDate: '2026-11-27', awayTeam: { id: 1, abbrev: 'SEA' }, homeTeam: { id: 2, abbrev: 'EDM' }, rosterSpots: [], plays: [play(1, 'goal', 1), play(2, 'penalty', 1), play(3, 'penalty', 2)] }
const saved = JSON.stringify({ selectedEventTypes: ['goal'] })
const ids = () => [...document.querySelectorAll('article')].map((a) => a.id)

describe('opening a view link', () => {
  beforeEach(() => {
    window.localStorage.setItem('gameTimelinePreferences', saved)
    window.history.replaceState({}, '', '/?gameId=7&view=plays&period=2&show=penalty')
    Element.prototype.scrollIntoView = vi.fn()
  })
  afterEach(() => {
    cleanup()
    window.history.replaceState({}, '', '/')
  })

  it('applies the shared filters without saving over the visitor’s own', () => {
    render(<GameTimeline gameData={game} />)
    expect(ids()).toEqual(['play-3'])
    expect(window.localStorage.getItem('gameTimelinePreferences')).toBe(saved)
  })

  it('saves again once the visitor chooses a filter', () => {
    render(<GameTimeline gameData={game} />)
    fireEvent.click(screen.getByRole('button', { name: /Goals/ }))
    expect(window.localStorage.getItem('gameTimelinePreferences')).toContain('penalty')
  })
})
