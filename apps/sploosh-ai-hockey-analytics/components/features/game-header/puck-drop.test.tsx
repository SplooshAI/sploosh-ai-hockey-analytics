import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PuckDrop, timeUntil } from './puck-drop'

describe('PuckDrop', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-30T20:00:00Z'))
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('words the wait by its size', () => {
    expect(timeUntil(5 * 60_000)).toBe('5 minutes')
    expect(timeUntil(3 * 3_600_000 + 60_000)).toBe('3 hours, 1 minute')
    expect(timeUntil(2 * 86_400_000 + 3 * 3_600_000)).toBe('2 days, 3 hours')
  })

  it('counts down to the start', () => {
    render(<PuckDrop startTimeUTC="2026-12-01T00:00:00Z" />)
    expect(screen.getByRole('heading')).toHaveTextContent('Puck drop in 4 hours')
  })

  it('covers a start that has passed or is unknown', () => {
    render(<PuckDrop startTimeUTC="2026-11-30T19:59:00Z" />)
    expect(screen.getByRole('heading')).toHaveTextContent('Puck drop any moment')
    cleanup()
    render(<PuckDrop />)
    expect(screen.getByRole('heading')).toHaveTextContent('Upcoming game')
  })
})
