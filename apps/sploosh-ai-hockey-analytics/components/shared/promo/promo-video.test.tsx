import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { capturePromoVideo } from '@/lib/analytics'
import { PromoVideo } from './promo-video'

vi.mock('@/lib/analytics', () => ({ capturePromoVideo: vi.fn() }))

describe('promo video', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('waits for a tap before loading the video, and never autoplays', () => {
    render(<PromoVideo place="home" />)
    const video = screen.getByLabelText(/one minute tour/)
    expect(video).toHaveAttribute('preload', 'none')
    expect(video).toHaveAttribute('poster', '/promo/hockey-analytics-tour-poster.jpg')
    expect(video).not.toHaveAttribute('autoplay')
  })

  it('counts a play and a finish once each, with where it was watched', () => {
    render(<PromoVideo place="whats_new" />)
    const video = screen.getByLabelText(/one minute tour/)
    fireEvent.play(video)
    fireEvent.play(video)
    fireEvent.ended(video)
    expect(vi.mocked(capturePromoVideo).mock.calls).toEqual([['played', 'whats_new'], ['finished', 'whats_new']])
  })
})
