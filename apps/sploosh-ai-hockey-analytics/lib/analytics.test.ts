import { afterEach, describe, expect, it, vi } from 'vitest'
import { capturePageview, entryKind, setAnalyticsEnabled } from './analytics'

afterEach(() => {
  setAnalyticsEnabled(true)
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function setup({ hostname = 'hockey-preview.sploosh.ai', token = 'test-token', doNotTrack = '0' } = {}) {
  vi.stubEnv('NEXT_PUBLIC_HOCKEY_POSTHOG_TOKEN', token)
  vi.stubGlobal('window', {
    location: { hostname, search: '?email=private', hash: '#secret' },
    localStorage: window.localStorage,
    dispatchEvent: window.dispatchEvent.bind(window),
  })
  vi.stubGlobal('navigator', { doNotTrack })
  const send = vi.fn().mockResolvedValue(new Response())
  vi.stubGlobal('fetch', send)
  return send
}

describe('capturePageview', () => {
  it('sends only allowlisted values, nothing from the address bar', () => {
    const send = setup()
    capturePageview('/', 'game', false)
    expect(send).toHaveBeenCalledOnce()
    const [url, request] = send.mock.calls[0]
    expect(url).toBe('https://us.i.posthog.com/i/v0/e/')
    expect(request).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' })
    expect(JSON.parse(request.body)).toEqual({
      api_key: 'test-token',
      event: '$pageview',
      distinct_id: expect.any(String),
      properties: {
        entry: 'game',
        has_tz: false,
        $pathname: '/',
        $current_url: 'https://hockey-preview.sploosh.ai/',
        $host: 'hockey-preview.sploosh.ai',
        $process_person_profile: false,
      },
    })
  })

  it.each([
    ['no token', { token: '' }],
    ['another host', { hostname: 'localhost' }],
    ['Do Not Track', { doNotTrack: '1' }],
  ])('sends nothing with %s', (_, options) => {
    const send = setup(options)
    capturePageview('/', 'default', false)
    expect(send).not.toHaveBeenCalled()
  })

  it('sends nothing for an unlisted path or after opting out', () => {
    const send = setup()
    capturePageview('/demo', 'default', false)
    setAnalyticsEnabled(false)
    capturePageview('/', 'default', false)
    expect(send).not.toHaveBeenCalled()
  })
})

describe('entryKind', () => {
  it.each([
    ['', 'default'],
    ['gameId=2024020053', 'game'],
    ['date=2026-11-28', 'date'],
    ['date=2026-11-28&gameId=2024020053', 'game'],
  ])('reads "%s" as %s', (query, expected) => {
    expect(entryKind(new URLSearchParams(query))).toBe(expected)
  })
})
