import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HOVER_CLOSE_DELAY_MS, HOVER_OPEN_DELAY_MS, HOVER_SWITCH_DELAY_MS } from '@/lib/utils/tooltip-placement'
import { ShotChart } from './shot-chart'

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}))

const play = (eventId: number, typeDescKey: string, xCoord: number) => ({
  eventId,
  typeDescKey,
  periodDescriptor: { number: 1 },
  timeInPeriod: '01:00',
  timeRemaining: '19:00',
  details: { xCoord, yCoord: 0, eventOwnerTeamId: 1, shootingPlayerId: 10 },
})

const game = {
  id: 1,
  gameDate: '2026-12-16',
  awayTeam: { id: 1, abbrev: 'SEA', placeName: { default: 'Seattle' }, commonName: { default: 'Kraken' } },
  homeTeam: { id: 2, abbrev: 'EDM', placeName: { default: 'Edmonton' }, commonName: { default: 'Oilers' } },
  rosterSpots: [{ playerId: 10, firstName: { default: 'Pat' }, lastName: { default: 'Shooter' } }],
  // A shot on goal and a missed shot, side by side
  plays: [play(1, 'shot-on-goal', 70), play(2, 'missed-shot', 74)],
} as never

// The open marker is rebuilt inside its highlight ring, so look markers up again rather than holding them
const markers = (container: HTMLElement) => Array.from(container.querySelectorAll<SVGCircleElement>('circle.cursor-pointer'))
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const shotOnGoal = () => screen.queryByText('Shot on Goal')
const missed = () => screen.queryByText('Missed Shot')
const popup = () => shotOnGoal()!.closest('div.fixed') as HTMLElement

describe('shot popup timing', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.useFakeTimers()
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  const setup = () => {
    const { container } = render(<ShotChart gameData={game} />)
    expect(markers(container)).toHaveLength(2)
    return { a: () => markers(container)[0], b: () => markers(container)[1] }
  }

  it('waits for the pointer to rest before opening', () => {
    const { a } = setup()
    fireEvent.mouseEnter(a(), { clientX: 300, clientY: 300 })
    expect(shotOnGoal()).toBeNull()
    wait(HOVER_OPEN_DELAY_MS - 1)
    expect(shotOnGoal()).toBeNull()
    wait(1)
    expect(shotOnGoal()).not.toBeNull()
  })

  it('opens nothing for a pointer that only passes over a marker', () => {
    const { a } = setup()
    fireEvent.mouseEnter(a(), { clientX: 300, clientY: 300 })
    wait(HOVER_OPEN_DELAY_MS / 2)
    fireEvent.mouseLeave(a())
    wait(HOVER_OPEN_DELAY_MS * 2)
    expect(shotOnGoal()).toBeNull()
  })

  it('stays a moment after the pointer leaves, then closes', () => {
    const { a } = setup()
    fireEvent.mouseEnter(a(), { clientX: 300, clientY: 300 })
    wait(HOVER_OPEN_DELAY_MS)
    fireEvent.mouseLeave(a())
    wait(HOVER_CLOSE_DELAY_MS - 1)
    expect(shotOnGoal()).not.toBeNull()
    wait(1)
    expect(shotOnGoal()).toBeNull()
  })

  it('stays open when the pointer comes straight back', () => {
    const { a } = setup()
    fireEvent.mouseEnter(a(), { clientX: 300, clientY: 300 })
    wait(HOVER_OPEN_DELAY_MS)
    fireEvent.mouseLeave(a())
    wait(HOVER_CLOSE_DELAY_MS / 2)
    fireEvent.mouseEnter(a(), { clientX: 300, clientY: 300 })
    wait(HOVER_CLOSE_DELAY_MS * 2)
    expect(shotOnGoal()).not.toBeNull()
  })

  it('moves to the neighboring marker faster than a first popup opens', () => {
    const { a, b } = setup()
    fireEvent.mouseEnter(a(), { clientX: 300, clientY: 300 })
    wait(HOVER_OPEN_DELAY_MS)
    fireEvent.mouseLeave(a())
    fireEvent.mouseEnter(b(), { clientX: 340, clientY: 300 })
    wait(HOVER_SWITCH_DELAY_MS - 1)
    expect(missed()).toBeNull()
    wait(1)
    expect(missed()).not.toBeNull()
    expect(shotOnGoal()).toBeNull()
  })

  it('closes with Escape', () => {
    const { a } = setup()
    fireEvent.mouseEnter(a(), { clientX: 300, clientY: 300 })
    wait(HOVER_OPEN_DELAY_MS)
    expect(shotOnGoal()).not.toBeNull()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(shotOnGoal()).toBeNull()
  })

  it('opens at once for a touch', () => {
    const { a } = setup()
    fireEvent.touchStart(a(), { touches: [{ clientX: 300, clientY: 300 }] })
    expect(shotOnGoal()).not.toBeNull()
  })

  it('does not slide into place, which would carry it across the pointer', () => {
    const { a } = setup()
    fireEvent.mouseEnter(a(), { clientX: 300, clientY: 300 })
    wait(HOVER_OPEN_DELAY_MS)
    expect(popup().className).not.toMatch(/transition/)
  })

  it('stays a moment after the pointer leaves the popup, and holds if it returns', () => {
    const { a } = setup()
    fireEvent.mouseEnter(a(), { clientX: 300, clientY: 300 })
    wait(HOVER_OPEN_DELAY_MS)
    fireEvent.mouseLeave(a())
    fireEvent.mouseEnter(popup())
    wait(HOVER_CLOSE_DELAY_MS * 2)
    expect(shotOnGoal()).not.toBeNull()

    fireEvent.mouseLeave(popup())
    wait(HOVER_CLOSE_DELAY_MS - 1)
    expect(shotOnGoal()).not.toBeNull()
    fireEvent.mouseEnter(popup())
    wait(HOVER_CLOSE_DELAY_MS * 2)
    expect(shotOnGoal()).not.toBeNull()

    fireEvent.mouseLeave(popup())
    wait(HOVER_CLOSE_DELAY_MS)
    expect(shotOnGoal()).toBeNull()
  })
})
