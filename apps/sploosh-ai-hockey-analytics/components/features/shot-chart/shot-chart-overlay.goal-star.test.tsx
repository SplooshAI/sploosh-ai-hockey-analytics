import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ShotChartOverlay } from './shot-chart-overlay'

const goal = { eventId: 1, result: 'goal', xCoord: -80, yCoord: 0, teamId: 1, playerId: 10, period: 1, time: '01:00', timeRemaining: '19:00' }

describe('goal marker', () => {
  it('has the gold outline the legend shows', () => {
    render(
      <svg>
        <ShotChartOverlay shots={[goal] as never} gameData={{ awayTeam: { id: 1, abbrev: 'SEA' }, homeTeam: { id: 2, abbrev: 'EDM' } }} />
      </svg>,
    )
    expect(screen.getByTestId('goal-star')).toHaveAttribute('stroke', '#FFD700')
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
