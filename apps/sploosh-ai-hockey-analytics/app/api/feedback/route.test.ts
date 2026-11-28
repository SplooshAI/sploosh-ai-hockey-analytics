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
