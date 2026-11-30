import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ShotChart } from './shot-chart'

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}))

const game = {
  id: 1,
  gameDate: '2026-11-27',
  awayTeam: { id: 1, abbrev: 'SEA', placeName: { default: 'Seattle' }, commonName: { default: 'Kraken' } },
  homeTeam: { id: 2, abbrev: 'EDM', placeName: { default: 'Edmonton' }, commonName: { default: 'Oilers' } },
  rosterSpots: [],
  plays: [],
} as never

const boxes = () => ['Goals', 'Shots', 'Miss/Block'].map((name) => screen.getByRole('checkbox', { name }))

describe('Clear Filters', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(cleanup)

  it('shows every kind of shot again', () => {
    render(<ShotChart gameData={game} />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Goals' }))
    expect(screen.getByRole('checkbox', { name: 'Goals' })).not.toBeChecked()

    fireEvent.click(screen.getByRole('button', { name: 'Clear Filters' }))

    for (const box of boxes()) expect(box).toBeChecked()
  })
})
