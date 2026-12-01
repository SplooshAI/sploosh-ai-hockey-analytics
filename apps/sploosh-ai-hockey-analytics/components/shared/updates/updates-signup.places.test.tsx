import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { captureUpdatesOpened, SIGNUP_PLACES } from '@/lib/analytics'
import { UpdatesSignup } from './updates-signup'
import { SIGNUP_LABEL } from './signup-label'

vi.mock('@/lib/analytics', async (original) => ({ ...(await original<typeof import('@/lib/analytics')>()), captureUpdatesOpened: vi.fn() }))
vi.mock('@/lib/updates', () => ({ showSignupForm: vi.fn() }))

describe('signup placements', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it.each(SIGNUP_PLACES)('names the %s button when it is opened', (place) => {
    render(<UpdatesSignup place={place} />)
    fireEvent.click(screen.getByRole('button', { name: SIGNUP_LABEL }))
    expect(captureUpdatesOpened).toHaveBeenCalledWith(place)
  })
})
