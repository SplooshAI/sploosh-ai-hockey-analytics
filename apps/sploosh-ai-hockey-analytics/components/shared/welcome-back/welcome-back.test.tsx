import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WelcomeBack } from './welcome-back'
import { captureWelcomeBack } from '@/lib/analytics'
import { forgetCurrentVisit } from '@/lib/visits'

vi.mock('@/lib/analytics', () => ({ captureWelcomeBack: vi.fn() }))

const daysAgo = (days: number) =>
  window.localStorage.setItem('hockey-visits', JSON.stringify({ first: 0, last: Date.now() - days * 86_400_000, count: 1, sinceLast: 'first visit' }))

describe('welcome back', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(() => {
    cleanup()
    forgetCurrentVisit()
    vi.clearAllMocks()
  })

  it('says nothing to a first visit', () => {
    render(<WelcomeBack />)
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  it('greets a return after a few days once, until there is more news', () => {
    daysAgo(3)
    render(<WelcomeBack />)
    expect(screen.getByRole('link', { name: "See what's new" })).toHaveAttribute('href', '/whats-new')
    fireEvent.click(screen.getByRole('button', { name: 'Later' }))
    expect(captureWelcomeBack).toHaveBeenCalledWith('dismissed')
    cleanup()
    forgetCurrentVisit()
    daysAgo(3)
    render(<WelcomeBack />)
    expect(screen.queryByRole('complementary')).toBeNull()
  })
})
