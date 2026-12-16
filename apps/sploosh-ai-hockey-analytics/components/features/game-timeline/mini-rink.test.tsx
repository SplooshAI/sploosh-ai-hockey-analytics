import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MiniRink } from './mini-rink'

describe('MiniRink markings', () => {
  it.each(['crease', 'net-front', 'zone', 'full'] as const)('paints the ice markings in the %s view', (zoom) => {
    const { container } = render(<MiniRink spot={{ x: -80, y: 3, zoom, distance: 9 }} isGoal />)
    const count = (mark: string) => container.querySelectorAll(`[data-mark="${mark}"]`).length
    expect(count('end-dot')).toBe(4)
    expect(count('neutral-dot')).toBe(4)
    expect(count('center-dot')).toBe(1)
    expect(count('trapezoid')).toBe(1)
    expect(count('creases')).toBe(1)
    expect(count('referee-crease')).toBe(1)
  })
})
