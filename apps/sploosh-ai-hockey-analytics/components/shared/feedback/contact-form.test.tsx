import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ContactForm } from './contact-form'
import { captureFeedbackSent } from '@/lib/analytics'

vi.mock('@/lib/analytics', () => ({ captureFeedbackSent: vi.fn() }))
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }))

describe('contact form', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  const write = (message = 'More charts please') => fireEvent.change(screen.getByLabelText('Message'), { target: { value: message } })

  it('offers a feature request, a bug, feedback and other', () => {
    render(<ContactForm />)
    expect(screen.getAllByRole('radio').map((radio) => (radio as HTMLInputElement).labels?.[0].textContent)).toEqual(['Bug', 'Feature request', 'Feedback', 'Other'])
    expect(screen.getByRole('radio', { name: 'Feedback' })).toBeChecked()
  })

  it('opens on the kind named in the address, and on Feedback for anything else', () => {
    render(<ContactForm initialKind="bug" />)
    expect(screen.getByRole('radio', { name: 'Bug' })).toBeChecked()
    cleanup()
    render(<ContactForm initialKind="nonsense" />)
    expect(screen.getByRole('radio', { name: 'Feedback' })).toBeChecked()
  })

  it('sends the kind, the words and the details, thanks the sender, and counts only the kind and place', async () => {
    const send = vi.fn().mockResolvedValue(new Response('{}'))
    vi.stubGlobal('fetch', send)
    render(<ContactForm />)
    fireEvent.click(screen.getByRole('radio', { name: 'Feature request' }))
    fireEvent.change(screen.getByLabelText(/Name/), { target: { value: 'Pat' } })
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'pat@example.com' } })
    fireEvent.change(screen.getByLabelText(/Subject/), { target: { value: 'Charts' } })
    write()
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Thanks, your message is on its way.')
    expect(send.mock.calls[0][0]).toBe('/api/feedback')
    expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject({
      kind: 'feature', name: 'Pat', email: 'pat@example.com', subject: 'Charts', message: 'More charts please', website: '', context: { version: expect.any(String) },
    })
    expect(captureFeedbackSent).toHaveBeenCalledOnce()
    expect(captureFeedbackSent).toHaveBeenCalledWith('feature', 'contact_page')
    expect(screen.getByRole('link', { name: 'Back to games' })).toHaveAttribute('href', '/')
  })

  it('leaves out the page details when the box is cleared', async () => {
    const send = vi.fn().mockResolvedValue(new Response('{}'))
    vi.stubGlobal('fetch', send)
    render(<ContactForm />)
    fireEvent.click(screen.getByRole('checkbox'))
    write()
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await screen.findByRole('status')
    expect(JSON.parse(send.mock.calls[0][1].body)).not.toHaveProperty('context')
  })

  it('says so, keeps what was typed and counts nothing when sending fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 503 })))
    render(<ContactForm />)
    fireEvent.change(screen.getByLabelText(/Subject/), { target: { value: 'Charts' } })
    write()
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect((await screen.findByRole('alert')).textContent).toContain('did not send')
    expect(screen.getByLabelText('Message')).toHaveValue('More charts please')
    expect(screen.getByLabelText(/Subject/)).toHaveValue('Charts')
    expect(captureFeedbackSent).not.toHaveBeenCalled()
  })

  it('tells the sender when there have been too many messages, and when the connection is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 429 })))
    render(<ContactForm />)
    write()
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Too many messages')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await vi.waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Check your connection'))
  })

  it('says a name and email are only needed for a reply, and what happens to them', () => {
    render(<ContactForm />)
    const hint = screen.getByText(/only if you would like a reply/)
    expect(hint).toHaveTextContent('used only to reply to you, and never in analytics')
    expect(screen.getByLabelText(/Email/)).toHaveAccessibleDescription(hint.textContent ?? '')
    expect(screen.getByLabelText(/Name/)).not.toBeRequired()
    expect(screen.getByLabelText(/Email/)).not.toBeRequired()
  })

  it.each([
    ['a name only', { name: 'Pat', email: '' }],
    ['an email only', { name: '', email: 'pat@example.com' }],
    ['both', { name: 'Pat', email: 'pat@example.com' }],
    ['neither', { name: '', email: '' }],
  ])('sends %s as typed, and analytics still hears only the kind and place', async (_label, who) => {
    const send = vi.fn().mockResolvedValue(new Response('{}'))
    vi.stubGlobal('fetch', send)
    render(<ContactForm />)
    fireEvent.change(screen.getByLabelText(/Name/), { target: { value: who.name } })
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: who.email } })
    write()
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await screen.findByRole('status')
    expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject(who)
    expect(captureFeedbackSent).toHaveBeenCalledWith('feedback', 'contact_page')
  })

  it('has a trap field people never see', () => {
    const { container } = render(<ContactForm />)
    const trap = container.querySelector('input[name="website"]') as HTMLInputElement
    expect(trap).toHaveClass('hidden')
    expect(trap).toHaveAttribute('tabindex', '-1')
  })
})
