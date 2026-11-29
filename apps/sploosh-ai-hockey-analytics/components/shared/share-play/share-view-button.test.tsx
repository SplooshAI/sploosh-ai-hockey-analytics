import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ShareViewButton } from './share-view-button'

vi.mock('@/lib/analytics', () => ({ captureViewShared: vi.fn() }))

const game = { id: 2026020421, awayTeam: { abbrev: 'OTT' }, homeTeam: { abbrev: 'CAR' } } as never

describe('ShareViewButton', () => {
  it('says "Share view" unless told otherwise', () => {
    render(<ShareViewButton game={game} surface="shot_chart" filters={() => ({ show: [] })} />)
    expect(screen.getByRole('button', { name: 'Share view' })).toBeInTheDocument()
  })

  it('takes a shorter label where space is tight, and keeps it on one line', () => {
    render(<ShareViewButton game={game} surface="shot_chart" filters={() => ({ show: [] })} label="Share" />)
    expect(screen.getByRole('button', { name: 'Share' })).toHaveClass('whitespace-nowrap')
  })
})
