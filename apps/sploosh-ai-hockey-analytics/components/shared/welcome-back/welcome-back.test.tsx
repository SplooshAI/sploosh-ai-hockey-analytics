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

  it('stacks its message on mobile, clears the fixed menu, and keeps both actions available', () => {
    daysAgo(3)
    render(<WelcomeBack />)

    const banner = screen.getByRole('complementary', { name: 'Welcome back' })
    expect(banner).toHaveClass('mt-14', 'flex-col', 'px-4', 'sm:flex-row', 'lg:mt-0')
    expect(banner).not.toHaveClass('pl-16')
    expect(screen.getByRole('link', { name: "See what's new" })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Later' })).toBeVisible()
    expect(screen.getByRole('link', { name: "See what's new" }).parentElement).toHaveClass('w-full', 'flex-wrap', 'sm:w-auto')
  })

  it('has the Zamboni and the Kraken Bear roll in under the actions', () => {
    daysAgo(3)
    render(<WelcomeBack />)
    const delivery = screen.getByTestId('news-delivery')
    expect(screen.getByRole('button', { name: 'Later' }).compareDocumentPosition(delivery) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(delivery).toHaveAttribute('aria-hidden', 'true')
    expect(delivery.querySelector('.bear-wave')).not.toBeNull()
  })
})
