import { describe, expect, it } from 'vitest'
import { ribbonLayout } from './brand-ribbon'

describe('brand ribbon', () => {
  const layout = ribbonLayout(1200, 80)

  it('leans the divide about the middle, away on the left and home on the right', () => {
    expect(layout.away).toBe('0,0 618.7,0 581.3,80 0,80')
    expect(layout.home).toBe('618.7,0 1200,0 1200,80 581.3,80')
  })

  it('sizes the name and robot from the height, so every size keeps the same shape', () => {
    expect(layout).toMatchObject({ fontSize: 27, robot: { width: 48, height: 43 }, gap: 14 })
    expect(ribbonLayout(2400, 160).fontSize).toBe(54)
  })
})
