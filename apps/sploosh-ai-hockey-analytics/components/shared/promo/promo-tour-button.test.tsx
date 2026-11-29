import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PromoTourButton } from './promo-tour-button'

vi.mock('@/lib/analytics', () => ({ capturePromoVideo: vi.fn() }))

describe('tour button', () => {
  afterEach(cleanup)

  it('shows no video until asked, then plays it, and closes with the button or Escape', () => {
    render(<PromoTourButton />)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.querySelector('video')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Watch the 1-minute tour' }))
    expect(document.querySelector('video')).toHaveAttribute('autoplay')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Watch the 1-minute tour' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
