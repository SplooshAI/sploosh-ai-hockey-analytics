import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from './route'

let sender = 0
const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request('http://localhost/api/feedback', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': `test-${sender}`, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }))
const good = { kind: 'bug', message: 'The chart is blank', email: 'fan@example.com', context: { version: '2.43.0', page: '/?gameId=1', device: 'Mobile' } }

describe('feedback route', () => {
  let send: ReturnType<typeof vi.fn>
  beforeEach(() => {
    sender += 1
    send = vi.fn().mockResolvedValue(new Response('{}'))
    vi.stubGlobal('fetch', send)
    vi.stubEnv('POSTMARK_API_KEY', 'test-token')
    vi.stubEnv('FEEDBACK_FROM_ADDRESS', 'app@example.com')
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('emails the message with the reply address and page details', async () => {
    expect((await post(good)).status).toBe(200)
    const mail = JSON.parse(send.mock.calls[0][1].body)
    expect(mail).toMatchObject({ From: 'app@example.com', To: 'app@example.com', ReplyTo: 'fan@example.com', Subject: 'Hockey Analytics: Bug' })
    expect(mail.TextBody).toContain('The chart is blank')
    expect(mail.TextBody).toContain('Version: 2.43.0')
  })

  it('takes an Other message with a name and subject, and puts both in the email', async () => {
    const other = { kind: 'other', message: 'Hello from a fan', name: 'Pat', subject: 'A question' }
    expect((await post(other)).status).toBe(200)
    const mail = JSON.parse(send.mock.calls[0][1].body)
    expect(mail.Subject).toBe('Hockey Analytics: Other - A question')
    expect(mail.TextBody).toContain('Name: Pat')
    expect(mail.TextBody).toContain('Reply address: not given')
  })

  it('keeps a subject or name on one line, so it cannot add a header', async () => {
    expect((await post({ ...good, subject: 'Hi\r\nBcc: a@b.co', name: 'Pat\nBcc: x@y.co' })).status).toBe(200)
    const mail = JSON.parse(send.mock.calls[0][1].body)
    expect(mail.Subject).not.toMatch(/[\r\n]/)
    expect(mail.Subject).toBe('Hockey Analytics: Bug - Hi Bcc: a@b.co')
    expect(mail.TextBody.split('\n').filter((line: string) => line.startsWith('Bcc:'))).toEqual([])
  })

  it('leaves out a name and subject that are too long', async () => {
    expect((await post({ ...good, subject: 'x'.repeat(201), name: 'y'.repeat(121) })).status).toBe(200)
    const mail = JSON.parse(send.mock.calls[0][1].body)
    expect(mail.Subject).toBe('Hockey Analytics: Bug')
    expect(mail.TextBody).toContain('Name: not given')
  })

  describe('who the message is from', () => {
    const sendAndRead = async (extra: Record<string, string>) => {
      expect((await post({ kind: 'feedback', message: 'Nice app', ...extra })).status).toBe(200)
      return JSON.parse(send.mock.calls[0][1].body)
    }

    it('a name only: shows the name, offers no reply, sets no Reply-To', async () => {
      const mail = await sendAndRead({ name: 'Pat' })
      expect(mail.TextBody.split('\n').slice(0, 2)).toEqual(['Name: Pat', 'Reply address: not given, they did not ask for a reply'])
      expect(mail).not.toHaveProperty('ReplyTo')
    })

    it('an email only: shows the address, sets Reply-To, name is not given', async () => {
      const mail = await sendAndRead({ email: 'fan@example.com' })
      expect(mail.TextBody.split('\n').slice(0, 2)).toEqual(['Name: not given', 'Reply address: fan@example.com (reply to this email to answer)'])
      expect(mail.ReplyTo).toBe('fan@example.com')
    })

    it('both: shows both, sets Reply-To, and the message follows them', async () => {
      const mail = await sendAndRead({ name: 'Pat', email: 'fan@example.com' })
      expect(mail.TextBody.split('\n').slice(0, 2)).toEqual(['Name: Pat', 'Reply address: fan@example.com (reply to this email to answer)'])
      expect(mail.TextBody.indexOf('Nice app')).toBeGreaterThan(mail.TextBody.indexOf('Reply address'))
      expect(mail.ReplyTo).toBe('fan@example.com')
    })

    it('neither: says so on both lines and sets no Reply-To', async () => {
      const mail = await sendAndRead({})
      expect(mail.TextBody.split('\n').slice(0, 2)).toEqual(['Name: not given', 'Reply address: not given, they did not ask for a reply'])
      expect(mail).not.toHaveProperty('ReplyTo')
    })

    it('an empty name or email counts as not given', async () => {
      const mail = await sendAndRead({ name: '  ', email: '' })
      expect(mail.TextBody.split('\n')[0]).toBe('Name: not given')
      expect(mail).not.toHaveProperty('ReplyTo')
    })
  })

  it.each([
    ['an unknown kind', { ...good, kind: 'spam' }],
    ['an empty message', { ...good, message: '   ' }],
    ['a long message', { ...good, message: 'x'.repeat(3001) }],
    ['an address with a header break', { ...good, email: 'a@b.co\r\nBcc: c@d.co' }],
    ['not JSON', 'nope'],
  ])('refuses %s', async (_name, body) => {
    expect((await post(body)).status).toBe(400)
    expect(send).not.toHaveBeenCalled()
  })

  it('drops a filled trap field quietly and refuses other content types', async () => {
    expect((await post({ ...good, website: 'spam.example' })).status).toBe(200)
    expect((await post(good, { 'content-type': 'text/plain' })).status).toBe(415)
    expect(send).not.toHaveBeenCalled()
  })

  it('limits how often one sender can write', async () => {
    for (let i = 0; i < 5; i++) expect((await post(good)).status).toBe(200)
    expect((await post(good)).status).toBe(429)
  })

  it('says so when email is not set up or fails', async () => {
    vi.stubEnv('POSTMARK_API_KEY', '')
    expect((await post(good)).status).toBe(503)
    vi.stubEnv('POSTMARK_API_KEY', 'test-token')
    send.mockResolvedValue(new Response('no', { status: 422 }))
    expect((await post(good)).status).toBe(502)
  })
})
