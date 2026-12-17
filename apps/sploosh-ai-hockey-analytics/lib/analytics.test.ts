import { afterEach, describe, expect, it, vi } from 'vitest'
import { captureNhlRateLimited, captureDateChanged, captureFilterChanged, captureGameShared, capturePromoVideo, captureWhatsNewTry, captureShotChartExported, captureShotChartPreviewed, captureLink, captureUpdateNotice, captureSectionViewed, captureGameViewed, capturePageview, captureUpdatesOpened, captureFeedbackSent, captureViewShared, captureViewLinkOpened, setCategoryEnabled, capturePlayEvent, entryKind, gameTitle, setAnalyticsEnabled } from './analytics'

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
    screen: { width: 1280, height: 800 },
  })
  vi.stubGlobal('navigator', { doNotTrack })
  const send = vi.fn().mockResolvedValue(new Response())
  vi.stubGlobal('fetch', send)
  return send
}

it('reports NHL rate limiting with the feed and retry flag', () => {
  const send = setup()
  captureNhlRateLimited('play_by_play', true)
  expect(send).toHaveBeenCalledOnce()
  expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject({
    event: 'nhl_rate_limited',
    properties: { endpoint: 'play_by_play', automatic_retry: true },
  })
})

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
        visitor: expect.stringMatching(/^(new|returning)$/),
        since_last: expect.any(String),
        $device_type: expect.any(String),
        $os: expect.any(String),
        $browser: expect.any(String),
        $screen_width: expect.any(Number),
        $screen_height: expect.any(Number),
        $pathname: '/',
        app_version: expect.any(String),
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
  const feed = {
    id: 2026020182,
    gameDate: '2026-11-28',
    awayTeam: { id: 10, abbrev: 'TOR' },
    homeTeam: { id: 3, abbrev: 'NYR' },
    rosterSpots: [{ playerId: 99, teamId: 10, firstName: { default: 'Test' }, lastName: { default: 'Skater' }, sweaterNumber: 12 }],
    plays: [
      { eventId: 1, timeRemaining: '15:00', periodDescriptor: { number: 1, periodType: 'REG' }, details: { scoringPlayerId: 99, awayScore: 1, homeScore: 0 } },
      { eventId: 2, timeRemaining: '04:10', periodDescriptor: { number: 2, periodType: 'REG' }, details: { shootingPlayerId: 99 } },
      { eventId: 3, timeRemaining: '01:00', periodDescriptor: { number: 3, periodType: 'REG' }, details: { awayScore: 1, homeScore: 1 } },
    ],
  }
  const ref = { surface: 'shot_chart' as const, game: feed, period: 1, eventId: 1, eventType: 'goal' }

  function sent(change: Partial<typeof ref>) {
    const send = setup()
    capturePlayEvent('replay_opened', { ...ref, ...change })
    return JSON.parse(send.mock.calls[0][1].body).properties
  }

  it('names the team, player, time and score, including the goal itself', () => {
    expect(sent({})).toMatchObject({
      team: 'TOR',
      player: 'Test Skater',
      sweater_number: 12,
      time_remaining: '15:00',
      away_score: 1,
      home_score: 0,
      $screen_name: `${base} - Replay: TOR goal, Test Skater (15:00 - 1st) - TOR 1 / NYR 0`,
    })
  })

  it('takes the score for another play from the goals before it only', () => {
    expect(sent({ eventId: 2, period: 2, eventType: 'missed-shot' }).$screen_name).toBe(
      `${base} - Replay: TOR missed-shot, Test Skater (04:10 - 2nd) - TOR 1 / NYR 0`,
    )
  })

  it('still sends when the feed does not have the play', () => {
    const properties = sent({ eventId: 404 })
    expect(properties.$screen_name).toBe(`${base} - Replay: goal (1st)`)
    expect(properties.player).toBeUndefined()
  })
})

describe('filter and section events', () => {
  it('names the filter and its state', () => {
    const send = setup()
    captureFilterChanged(game, { surface: 'timeline', filter: 'event_type', value: 'hit', enabled: true })
    expect(JSON.parse(send.mock.calls[0][1].body).properties).toMatchObject({
      surface: 'timeline',
      filter: 'event_type',
      value: 'hit',
      enabled: true,
      $screen_name: `${base} - Filter: timeline event_type hit on`,
    })
  })

  it('names the section', () => {
    const send = setup()
    captureSectionViewed(game, 'statistics')
    expect(JSON.parse(send.mock.calls[0][1].body).properties.$screen_name).toBe(`${base} - Section: statistics`)
  })
})

describe('section stage', () => {
  it.each([['FUT', 'before'], ['PRE', 'before'], ['LIVE', 'during'], ['CRIT', 'during'], ['FINAL', 'final'], ['OFF', 'final']])('sends a %s game as %s', (gameState, stage) => {
    const send = setup()
    captureSectionViewed({ ...game, gameState }, 'goalies')
    expect(JSON.parse(send.mock.calls[0][1].body).properties.stage).toBe(stage)
  })
})

describe('sharing and links', () => {
  const events = (send: ReturnType<typeof setup>) => send.mock.calls.map((c) => JSON.parse(c[1].body))

  it('adds the broad device categories to every event, and no user agent', () => {
    const send = setup()
    captureGameShared(game, 'copied')
    const { properties } = events(send)[0]
    expect(properties).toMatchObject({ $device_type: expect.any(String), $os: expect.any(String), $browser: expect.any(String) })
    expect(JSON.stringify(properties)).not.toContain('Mozilla')
  })

  it('leaves out a category or the device details once turned off', () => {
    const send = setup()
    setCategoryEnabled('sharing', false)
    setCategoryEnabled('device', false)
    captureGameShared(game, 'copied')
    captureDateChanged(new Date(), 'arrow')
    setCategoryEnabled('sharing', true)
    setCategoryEnabled('device', true)
    expect(events(send).map((e) => e.event)).toEqual(['date_changed'])
    expect(events(send)[0].properties).not.toHaveProperty('$device_type')
    expect(events(send)[0].properties).not.toHaveProperty('$screen_width')
  })

  it('says which filtered view was shared or opened', () => {
    const send = setup()
    captureViewShared(game, 'timeline', 'copied')
    captureViewLinkOpened(game, 'shot_chart')
    expect(events(send).map((e) => [e.event, e.properties.surface])).toEqual([['view_shared', 'timeline'], ['view_link_opened', 'shot_chart']])
  })

  it('counts feedback by kind only', () => {
    const send = setup()
    captureFeedbackSent('bug', 'settings')
    expect(events(send)[0]).toMatchObject({ event: 'feedback_sent', properties: { kind: 'bug', from: 'settings' } })
    // Who wrote is never an input here, so it cannot be in the event
    expect(Object.keys(events(send)[0].properties)).not.toEqual(expect.arrayContaining(['name']))
    expect(Object.keys(events(send)[0].properties)).not.toContain('email')
    expect(JSON.stringify(events(send)[0])).not.toContain('@')
    captureFeedbackSent('other', 'contact_page')
    expect(events(send)[1]).toMatchObject({ event: 'feedback_sent', properties: { kind: 'other', from: 'contact_page' } })
  })

  it('counts the updates signup by where it was opened', () => {
    const send = setup()
    captureUpdatesOpened('footer')
    expect(events(send)[0]).toMatchObject({ event: 'updates_opened', properties: { place: 'footer' } })
  })

  it('says new or returning on a page view, and nothing once that switch is off', () => {
    const send = setup()
    capturePageview('/', 'default', false)
    setCategoryEnabled('visits', false)
    capturePageview('/', 'default', false)
    setCategoryEnabled('visits', true)
    const [on, off] = events(send)
    expect(on.properties).toHaveProperty('visitor')
    expect(off.properties).not.toHaveProperty('visitor')
    expect(off.properties).not.toHaveProperty('since_last')
  })

  it('says how a play was shared', () => {
    const send = setup()
    capturePlayEvent('play_shared', { surface: 'timeline', game, period: 1, eventId: 1, eventType: 'goal' }, { method: 'copied' })
    expect(events(send)[0]).toMatchObject({ event: 'play_shared', properties: { method: 'copied', surface: 'timeline', event_id: 1 } })
  })

  it('reports the export preview, then the format and scorebug saved', () => {
    const send = setup()
    const view = { team: 'all', period: '2', shots: 'goal' }
    captureShotChartPreviewed(game, view)
    captureShotChartExported(game, { ...view, format: 'png', scorebug: 'large', legend: true, stats: false, method: 'share_sheet' })
    expect(events(send)[0]).toMatchObject({ event: 'shot_chart_export_previewed', properties: view })
    expect(events(send)[1]).toMatchObject({
      event: 'shot_chart_exported',
      properties: { ...view, format: 'png', scorebug: 'large', legend: true, stats: false, method: 'share_sheet', $screen_name: `${base} - Exported shot chart: PNG, large scorebug` },
    })
  })

  it('says whether the tour video was played, and where', () => {
    const send = setup()
    capturePromoVideo('played', 'home')
    expect(events(send)[0]).toMatchObject({ event: 'promo_video', properties: { action: 'played', place: 'home' } })
  })

  it('says which change someone went to try from What\'s new', () => {
    const send = setup()
    captureWhatsNewTry('2026-12-05-home-and-away-goals')
    expect(events(send)[0]).toMatchObject({ event: 'whats_new_try', properties: { release: '2026-12-05-home-and-away-goals' } })
  })

  it('never counts a browser driven by a test or a script', () => {
    const send = setup()
    Object.defineProperty(navigator, 'webdriver', { configurable: true, value: true })
    captureGameShared(game, 'copied')
    Object.defineProperty(navigator, 'webdriver', { configurable: true, value: false })
    expect(send).not.toHaveBeenCalled()
  })

  it('sends how a game was shared', () => {
    const send = setup()
    captureGameShared(game, 'copied')
    expect(events(send)[0]).toMatchObject({ event: 'game_shared', properties: { method: 'copied', $screen_name: `${base} - Shared: link copied` } })
  })

  it('names a link by what it is, never by its address', () => {
    const send = setup()
    captureLink('https://www.nhl.com/gamecenter/sea-vs-edm/1?x=private', false)
    const [sent] = events(send)
    expect(sent).toMatchObject({ event: 'outbound_link_opened', properties: { target: 'nhl', qr_code: false } })
    expect(JSON.stringify(sent)).not.toContain('private')
  })

  it.each([
    ['https://www.nhl.com/x', 'Link: NHL'],
    ['https://www.sploosh.ai/', 'Link: Sploosh.AI'],
    ['https://github.com/SplooshAI', 'Link: GitHub'],
  ])('shows %s as "%s"', (href, title) => {
    const send = setup()
    captureLink(href, false)
    expect(events(send)[0].properties.$screen_name).toBe(title)
  })

  it('tells a game share code from the app share code', () => {
    const send = setup()
    captureLink('https://hockey-preview.sploosh.ai/?gameId=2026020414', true)
    captureLink('https://hockey-preview.sploosh.ai/', true)
    expect(events(send).map((e) => e.properties.$screen_name)).toEqual(['Share QR: game #2026020414', 'Share QR: app'])
  })

  it('ignores other links', () => {
    const send = setup()
    captureLink('https://example.com/', false)
    captureLink('https://hockey-preview.sploosh.ai/privacy', false)
    captureLink('not a url', false)
    expect(send).not.toHaveBeenCalled()
  })
})

describe('update notice events', () => {
  it('names the versions', () => {
    const send = setup()
    captureUpdateNotice('update_notice_shown', '2.0.0', '2.1.0')
    expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject({
      event: 'update_notice_shown',
      properties: { from_version: '2.0.0', to_version: '2.1.0', $screen_name: 'New version 2.1.0: shown' },
    })
  })
})
