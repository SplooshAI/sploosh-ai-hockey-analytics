import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { setAnalyticsEnabled } from '@/lib/analytics'
import { AnalyticsPreference } from './analytics-preference'

afterEach(() => setAnalyticsEnabled(true))

describe('AnalyticsPreference', () => {
  it('is on by default and remembers being turned off', () => {
    render(<AnalyticsPreference />)
    const toggle = screen.getByRole('switch', { name: 'Analytics' })
    expect(toggle.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-checked')).toBe('false')
    expect(window.localStorage.getItem('hockey-analytics-off')).toBe('1')
  })
})
