import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Scorebug } from './scorebug'

const bug = (variant: 'split' | 'keeper') =>
  render(<Scorebug variant={variant} awayTeam={{ abbrev: 'SEA' }} homeTeam={{ abbrev: 'EDM' }} status="Final" statusClass="" showSog />)

describe('Scorebug divide', () => {
  it('turns the slanted divide about the status plate', () => {
    bug('split')
    expect(screen.getByTestId('scorebug-divide')).toHaveClass('left-[calc(50%+2px)]', 'origin-[0_50px]', '-skew-x-[25deg]')
  })

  it('is only drawn on the split look', () => {
    bug('keeper')
    expect(screen.queryByTestId('scorebug-divide')).toBeNull()
  })
})
