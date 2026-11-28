import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { captureLink } from '@/lib/analytics'
import { AnalyticsLinks } from './analytics-links'

vi.mock('@/lib/analytics', () => ({ captureLink: vi.fn() }))

describe('AnalyticsLinks', () => {
  it('reports a clicked link and whether it is a QR code', () => {
    render(
      <>
        <AnalyticsLinks />
        <a href="https://www.sploosh.ai/">Sploosh</a>
        <figure data-variant="nhl">
          <a href="https://www.nhl.com/gamecenter/1">
            <span>code</span>
          </a>
        </figure>
      </>,
    )
    fireEvent.click(screen.getByText('Sploosh'))
    fireEvent.click(screen.getByText('code'))
    expect(captureLink).toHaveBeenNthCalledWith(1, 'https://www.sploosh.ai/', false)
    expect(captureLink).toHaveBeenNthCalledWith(2, 'https://www.nhl.com/gamecenter/1', true)
  })
})
