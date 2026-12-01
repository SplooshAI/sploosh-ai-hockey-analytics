import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { UpdatesSignup } from './updates-signup'
import { showSignupForm } from '@/lib/updates'
import { captureUpdatesOpened } from '@/lib/analytics'

vi.mock('@/lib/updates', () => ({ showSignupForm: vi.fn() }))
vi.mock('@/lib/analytics', () => ({ captureUpdatesOpened: vi.fn() }))

describe('updates signup', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('takes its full height at once, so the arriving form does not move it', () => {
    render(<UpdatesSignup place="footer" />)
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Sploosh.AI: Hockey Analytics updates and surprises' }))
    expect(screen.getByRole('dialog')).toHaveClass('h-full', 'max-h-176')
  })

  it('keeps the form hidden until the Zamboni has crossed', () => {
    vi.useFakeTimers()
    render(<UpdatesSignup place="footer" />)
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Sploosh.AI: Hockey Analytics updates and surprises' }))
    expect(screen.getByTestId('updates-form')).toHaveClass('invisible')
    act(() => vi.advanceTimersByTime(4999))
    expect(screen.getByTestId('updates-form')).toHaveClass('invisible')
    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByTestId('updates-form')).not.toHaveClass('invisible')
    vi.useRealTimers()
  })

  it('loads Flodesk only after the visitor asks', async () => {
    render(<UpdatesSignup place="footer" />)
    expect(showSignupForm).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Sploosh.AI: Hockey Analytics updates and surprises' }))
    await waitFor(() => expect(showSignupForm).toHaveBeenCalledOnce())
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(captureUpdatesOpened).toHaveBeenCalledWith('footer')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })


  it('has a short wording for narrow spaces and keeps the full name for screen readers', () => {
    render(<UpdatesSignup place="header" />)
    const button = screen.getByRole('button', { name: 'Subscribe to Sploosh.AI: Hockey Analytics updates and surprises' })
    expect(screen.getByText('Subscribe for updates and surprises!')).toHaveClass('@[16rem]:inline', '@md:hidden')
    expect(button).toHaveClass('whitespace-nowrap')
  })
})
