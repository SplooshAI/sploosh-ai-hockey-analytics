import { describe, expect, it } from 'vitest'
import { HOVER_CLOSE_DELAY_MS, HOVER_OPEN_DELAY_MS, HOVER_SWITCH_DELAY_MS, placeTooltip } from './tooltip-placement'

const viewport = { width: 1280, height: 900 }
const popup = { width: 300, height: 240 }
const pointer = { x: 640, y: 450 }

describe('hover timing', () => {
  it('waits to open, switches faster than it opens, and lingers before closing', () => {
    expect(HOVER_OPEN_DELAY_MS).toBeGreaterThan(HOVER_SWITCH_DELAY_MS)
    expect(HOVER_CLOSE_DELAY_MS).toBeGreaterThanOrEqual(HOVER_SWITCH_DELAY_MS)
  })
})

describe('placeTooltip', () => {
  it('goes above the marker when nothing is near', () => {
    const placed = placeTooltip({ pointer, popup, viewport, markers: [] })
    expect(placed.side).toBe('above')
    expect(placed.top + popup.height).toBeLessThanOrEqual(pointer.y)
    expect(placed.left).toBe(pointer.x - popup.width / 2)
  })

  it('moves to the side with fewer markers under it', () => {
    // A neighbor right above, and none below
    const placed = placeTooltip({ pointer, popup, viewport, markers: [{ x: 650, y: 380 }, { x: 600, y: 300 }] })
    expect(placed.side).toBe('below')
    expect(placed.covered).toBe(0)
  })

  it('never sits on the marker being looked at, even when that is the only way to cover fewer', () => {
    const everywhere = Array.from({ length: 40 }, (_, i) => ({ x: 100 + (i % 10) * 120, y: 100 + Math.floor(i / 10) * 200 }))
    const placed = placeTooltip({ pointer, popup, viewport, markers: everywhere })
    const covers = pointer.x > placed.left && pointer.x < placed.left + popup.width && pointer.y > placed.top && pointer.y < placed.top + popup.height
    expect(covers).toBe(false)
  })

  it('protects the markers beside the pointer before those further off', () => {
    // Three far markers under the popup's top spot are cheaper than one right beside the pointer
    const beside = { x: 700, y: 330 }
    const far = [{ x: 560, y: 300 }, { x: 640, y: 120 }, { x: 720, y: 120 }, { x: 600, y: 200 }]
    const placed = placeTooltip({ pointer, popup, viewport, markers: [beside, ...far, ...Array.from({ length: 6 }, (_, i) => ({ x: 560 + i * 30, y: 600 }))] })
    const covers = (m: { x: number; y: number }) => m.x > placed.left && m.x < placed.left + popup.width && m.y > placed.top && m.y < placed.top + popup.height
    expect(covers(beside)).toBe(false)
  })

  it('keeps the popup on screen near an edge', () => {
    const placed = placeTooltip({ pointer: { x: 20, y: 30 }, popup, viewport, markers: [] })
    expect(placed.left).toBeGreaterThanOrEqual(12)
    expect(placed.top).toBeGreaterThanOrEqual(12)
    const far = placeTooltip({ pointer: { x: 1270, y: 890 }, popup, viewport, markers: [] })
    expect(far.left + popup.width).toBeLessThanOrEqual(viewport.width)
    expect(far.top + popup.height).toBeLessThanOrEqual(viewport.height)
  })

  it('prefers above, then below, right and left, when they cover the same', () => {
    const marker = { x: 640, y: 50 }
    const placed = placeTooltip({ pointer: { x: 640, y: 60 }, popup, viewport, markers: [marker] })
    expect(['below', 'right', 'left']).toContain(placed.side)
    expect(placed.side).toBe('below')
  })
})
