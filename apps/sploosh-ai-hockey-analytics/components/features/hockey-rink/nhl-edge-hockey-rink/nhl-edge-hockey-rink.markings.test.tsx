import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NHLEdgeHockeyRink } from './nhl-edge-hockey-rink'

describe('NHLEdgeHockeyRink markings', () => {
  it('paints the markings at full strength unless asked otherwise', () => {
    render(<NHLEdgeHockeyRink />)
    expect(screen.getByTestId('rink-markings').getAttribute('opacity')).toBe('1')
  })

  it('fades only the markings, so the ice and center logo stay', () => {
    const { container } = render(<NHLEdgeHockeyRink markingsOpacity={0.4} centerIceLogo="/logo.png" />)
    const markings = screen.getByTestId('rink-markings')
    expect(markings.getAttribute('opacity')).toBe('0.4')
    expect(markings.querySelector('image')).toBeNull()
    expect(container.querySelector('image')).not.toBeNull()
  })
})
