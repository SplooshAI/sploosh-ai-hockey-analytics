import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FeedbackForm } from './feedback-form'
import { captureFeedbackSent } from '@/lib/analytics'

vi.mock('@/lib/analytics', () => ({ captureFeedbackSent: vi.fn() }))

describe('feedback form', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })
  const fill = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Feature' }))
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'More charts' } })
  }

  it('sends the choice, message, and details, and counts only the kind', async () => {
    const send = vi.fn().mockResolvedValue(new Response('{}'))
    vi.stubGlobal('fetch', send)
    render(<FeedbackForm onBack={vi.fn()} />)
    fill()
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await screen.findByRole('status')
    expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject({ kind: 'feature', message: 'More charts', context: { page: '/' } })
    expect(captureFeedbackSent).toHaveBeenCalledWith('feature', 'settings')
  })

  it('sends a name and email so there is someone to reply to', async () => {
    const send = vi.fn().mockResolvedValue(new Response('{}'))
    vi.stubGlobal('fetch', send)
    render(<FeedbackForm onBack={vi.fn()} />)
    fill()
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Pat' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'pat@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await screen.findByRole('status')
    expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject({ name: 'Pat', email: 'pat@example.com' })
    expect(captureFeedbackSent).toHaveBeenCalledWith('feature', 'settings')
  })

  it('keeps the message when sending fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 503 })))
    render(<FeedbackForm onBack={vi.fn()} />)
    fill()
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await screen.findByRole('alert')
    expect(screen.getByLabelText('Message')).toHaveValue('More charts')
    expect(captureFeedbackSent).not.toHaveBeenCalled()
  })
})
