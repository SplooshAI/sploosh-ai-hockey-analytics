import { differenceInCalendarDays, format } from 'date-fns'

// All PostHog events go through this file. Send allowlisted values only, never the raw
// address bar, free text, or personal data. Events: docs/deployment/analytics.md
const productionHost = 'hockey-preview.sploosh.ai'
const endpoint = 'https://us.i.posthog.com/i/v0/e/'
const preferenceKey = 'hockey-analytics-off'
const preferenceEvent = 'hockey-analytics-preference'
const routes = new Set(['/', '/privacy'])

let optedOutInMemory: boolean | undefined
let visitId: string | undefined

export function optedOut(): boolean {
  try {
    return optedOutInMemory ?? window.localStorage.getItem(preferenceKey) === '1'
  } catch {
    return optedOutInMemory ?? false
  }
}

export function setAnalyticsEnabled(enabled: boolean) {
  optedOutInMemory = !enabled
  try {
    if (enabled) window.localStorage.removeItem(preferenceKey)
    else window.localStorage.setItem(preferenceKey, '1')
    optedOutInMemory = undefined
  } catch {
    // The in-memory preference still applies if the browser blocks storage.
  }
  if (!enabled) visitId = undefined
  window.dispatchEvent(new Event(preferenceEvent))
}

export function subscribeToAnalyticsPreference(listener: () => void) {
  window.addEventListener(preferenceEvent, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(preferenceEvent, listener)
    window.removeEventListener('storage', listener)
  }
}

export type Entry = 'default' | 'game' | 'date'

export function entryKind(params: { has: (name: string) => boolean }): Entry {
  if (params.has('gameId')) return 'game'
  return params.has('date') ? 'date' : 'default'
}

export function capturePageview(pathname: string, entry: Entry, hasTz: boolean) {
  if (!routes.has(pathname)) return
  // $current_url fills PostHog's URL / Screen column, built from the allowlisted path
  capture('$pageview', pathname, { entry, has_tz: hasTz, $current_url: `https://${productionHost}${pathname}` })
}

export interface ViewedGame {
  id: number
  gameDate: string
  gameState: string
  awayTeam: { abbrev: string; score?: number }
  homeTeam: { abbrev: string; score?: number }
  clock?: { timeRemaining?: string; inIntermission?: boolean }
  periodDescriptor?: { number?: number; periodType?: string }
}

export type GameVia = 'link' | 'sidebar'

function periodName({ number = 1, periodType }: NonNullable<ViewedGame['periodDescriptor']>) {
  if (periodType === 'SO') return 'SO'
  if (periodType === 'OT') return number > 4 ? `${number - 3}OT` : 'OT'
  return ['1st', '2nd', '3rd'][number - 1] ?? `P${number}`
}

/** Reads like `2026.11.28 TOR @ NYR (#2026020182) - TOR 2 / NYR 0 (13:38 - 1st)` */
export function gameTitle({ id, gameDate, gameState, awayTeam, homeTeam, clock, periodDescriptor }: ViewedGame) {
  const title = `${gameDate.replaceAll('-', '.')} ${awayTeam.abbrev} @ ${homeTeam.abbrev} (#${id})`
  if (gameState === 'FUT' || gameState === 'PRE') return `${title} - Scheduled`

  const score = `${awayTeam.abbrev} ${awayTeam.score ?? 0} / ${homeTeam.abbrev} ${homeTeam.score ?? 0}`
  const period = periodDescriptor ? periodName(periodDescriptor) : undefined
  let when: string | undefined
  if (gameState === 'FINAL' || gameState === 'OFF') {
    when = periodDescriptor && periodDescriptor.periodType !== 'REG' ? `Final - ${period}` : 'Final'
  } else if (period === 'SO') {
    when = 'SO'
  } else if (period) {
    when = [clock?.timeRemaining, clock?.inIntermission ? `${period} INT` : period].filter(Boolean).join(' - ')
  }
  return when ? `${title} - ${score} (${when})` : `${title} - ${score}`
}

export function captureGameViewed(game: ViewedGame, via: GameVia) {
  capture('game_viewed', '/', {
    via,
    game_id: game.id,
    game_date: game.gameDate,
    away: game.awayTeam.abbrev,
    home: game.homeTeam.abbrev,
    game_state: game.gameState,
    gamecenter_url: `https://www.nhl.com/gamecenter/${game.id}`,
    // Without a $current_url, URL / Screen shows this instead
    $screen_name: gameTitle(game),
  })
}

export type DateVia = 'arrow' | 'calendar' | 'today' | 'first_game'

export function captureDateChanged(date: Date, via: DateVia) {
  const day = format(date, 'yyyy-MM-dd')
  capture('date_changed', '/', {
    via,
    date: day,
    days_from_today: differenceInCalendarDays(date, new Date()),
    $screen_name: `${day.replaceAll('-', '.')} games`,
  })
}

/** Which play, in which game, a shot detail or replay belongs to */
export interface PlayRef {
  surface: 'shot_chart' | 'timeline'
  game: { id: number; gameDate: string; awayTeam: { abbrev: string }; homeTeam: { abbrev: string } }
  eventType: string
  period: number
  eventId: number
}

export type PlayEvent = 'shot_detail_opened' | 'replay_opened' | 'replay_failed'

const playLabels: Record<PlayEvent, string> = {
  shot_detail_opened: 'Shot detail',
  replay_opened: 'Replay',
  replay_failed: 'Replay failed',
}

export function capturePlayEvent(event: PlayEvent, { surface, game, eventType, period, eventId }: PlayRef) {
  const { id, gameDate, awayTeam, homeTeam } = game
  capture(event, '/', {
    surface,
    event_type: eventType,
    period,
    event_id: eventId,
    game_id: id,
    game_date: gameDate,
    away: awayTeam.abbrev,
    home: homeTeam.abbrev,
    $screen_name: `${gameDate.replaceAll('-', '.')} ${awayTeam.abbrev} @ ${homeTeam.abbrev} (#${id}) - ${playLabels[event]}: ${eventType}, period ${period}`,
  })
}

function capture(
  event: '$pageview' | 'game_viewed' | 'date_changed' | PlayEvent,
  pathname: string,
  properties: Record<string, string | number | boolean>,
) {
  const token = process.env.NEXT_PUBLIC_HOCKEY_POSTHOG_TOKEN
  if (!token || window.location.hostname !== productionHost || optedOut() || navigator.doNotTrack === '1') return

  visitId ??= crypto.randomUUID()
  void fetch(endpoint, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: token,
      event,
      distinct_id: visitId,
      properties: {
        ...properties,
        $pathname: pathname,
        $host: productionHost,
        $process_person_profile: false,
      },
    }),
  }).catch(() => {
    // The app works independently of analytics delivery.
  })
}
