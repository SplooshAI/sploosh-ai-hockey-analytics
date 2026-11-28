import { afterEach, describe, expect, it, vi } from 'vitest'
import { captureDateChanged, captureGameViewed, capturePageview, capturePlayEvent, entryKind, gameTitle, setAnalyticsEnabled } from './analytics'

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

const game = {
  id: 2026020182,
  gameDate: '2026-11-28',
  gameState: 'LIVE',
  awayTeam: { abbrev: 'TOR', score: 2 },
  homeTeam: { abbrev: 'NYR', score: 0 },
  clock: { timeRemaining: '13:38', inIntermission: false },
  periodDescriptor: { number: 1, periodType: 'REG' },
}
const base = '2026.11.28 TOR @ NYR (#2026020182)'

describe('gameTitle', () => {
  it.each([
    ['live', {}, `${base} - TOR 2 / NYR 0 (13:38 - 1st)`],
    ['intermission', { clock: { timeRemaining: '12:00', inIntermission: true } }, `${base} - TOR 2 / NYR 0 (12:00 - 1st INT)`],
    ['overtime', { periodDescriptor: { number: 4, periodType: 'OT' } }, `${base} - TOR 2 / NYR 0 (13:38 - OT)`],
    ['shootout', { periodDescriptor: { number: 5, periodType: 'SO' } }, `${base} - TOR 2 / NYR 0 (SO)`],
    ['final', { gameState: 'OFF', periodDescriptor: { number: 3, periodType: 'REG' } }, `${base} - TOR 2 / NYR 0 (Final)`],
    ['final in overtime', { gameState: 'FINAL', periodDescriptor: { number: 4, periodType: 'OT' } }, `${base} - TOR 2 / NYR 0 (Final - OT)`],
    ['scheduled', { gameState: 'FUT' }, `${base} - Scheduled`],
  ])('describes a %s game', (_, change, expected) => {
    expect(gameTitle({ ...game, ...change })).toBe(expected)
  })
})

describe('game and date events', () => {
  it('sends the game with its title as URL / Screen and no URL', () => {
    const send = setup()
    captureGameViewed(game, 'sidebar')
    const body = JSON.parse(send.mock.calls[0][1].body)
    expect(body.event).toBe('game_viewed')
    expect(body.properties).toMatchObject({
      via: 'sidebar',
      game_id: 2026020182,
      away: 'TOR',
      home: 'NYR',
      game_state: 'LIVE',
      gamecenter_url: 'https://www.nhl.com/gamecenter/2026020182',
      $screen_name: `${base} - TOR 2 / NYR 0 (13:38 - 1st)`,
    })
    expect(body.properties.$current_url).toBeUndefined()
  })

  it('sends the chosen date and its distance from today', () => {
    const send = setup()
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    captureDateChanged(tomorrow, 'arrow')
    const body = JSON.parse(send.mock.calls[0][1].body)
    expect(body.event).toBe('date_changed')
    expect(body.properties).toMatchObject({ via: 'arrow', days_from_today: 1 })
  })
})

describe('play events', () => {
  it('names the game and play in URL / Screen', () => {
    const send = setup()
    capturePlayEvent('replay_opened', { surface: 'shot_chart', game, eventType: 'goal', period: 2, eventId: 42 })
    const body = JSON.parse(send.mock.calls[0][1].body)
    expect(body.event).toBe('replay_opened')
    expect(body.properties).toMatchObject({
      surface: 'shot_chart',
      event_type: 'goal',
      period: 2,
      event_id: 42,
      game_id: 2026020182,
      $screen_name: `${base} - Replay: goal, period 2`,
    })
  })
})
