import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { scorebugColors } from '@/lib/utils/scorebug-style'
import { ShotChartOverlay } from './shot-chart-overlay'

const goal = { eventId: 1, result: 'goal', xCoord: -80, yCoord: 0, teamId: 1, playerId: 10, period: 1, time: '01:00', timeRemaining: '19:00' }

describe('goal marker', () => {
  it.each([
    ['SJS', 'NYR'], ['FLA', 'OTT'], ['SEA', 'EDM'],
  ])('dresses %s goals in road whites and %s goals in solid color', (away, home) => {
    render(
      <svg>
        <ShotChartOverlay shots={[goal, { ...goal, eventId: 2, teamId: 2 }] as never} gameData={{ awayTeam: { id: 1, abbrev: away }, homeTeam: { id: 2, abbrev: home } }} />
      </svg>,
    )
    const colors = scorebugColors(away, home)
    const [road, host] = screen.getAllByTestId('goal-star')
    expect(road).toHaveAttribute('fill', '#ffffff')
    expect(road).toHaveAttribute('stroke', colors.away)
    expect(host).toHaveAttribute('fill', colors.home)
    expect(host).toHaveAttribute('stroke', colors.home)
  })

  it('draws a goal above shots taken after it, so its star can be reached', () => {
    const later = { ...goal, eventId: 2, result: 'missed-shot' }
    const { container } = render(
      <svg>
        <ShotChartOverlay shots={[goal, later] as never} gameData={{ awayTeam: { id: 1, abbrev: 'SEA' }, homeTeam: { id: 2, abbrev: 'EDM' } }} />
      </svg>,
    )
    const miss = container.querySelector('line') as Element
    expect(miss.compareDocumentPosition(screen.getByTestId('goal-star')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
