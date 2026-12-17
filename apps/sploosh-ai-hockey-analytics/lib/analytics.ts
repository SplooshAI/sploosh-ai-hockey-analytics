import { differenceInCalendarDays, format } from 'date-fns'
import { deviceDetails, deviceKind, loadDeviceHints } from './device'
import { getVersionInfo } from './version'
import { currentVisit } from './visits'
import { isFinalGameState } from './utils/formatters'

// All PostHog events go through this file. Send allowlisted values only, never the raw
// address bar, free text, or personal data. Events: docs/deployment/analytics.md
const productionHost = 'hockey-preview.sploosh.ai'
const endpoint = 'https://us.i.posthog.com/i/v0/e/'
const preferenceKey = 'hockey-analytics-off'
const preferenceEvent = 'hockey-analytics-preference'
const routes = new Set(['/', '/contact', '/privacy', '/thanks', '/whats-new'])

let optedOutInMemory: boolean | undefined
let visitId: string | undefined

if (typeof navigator !== 'undefined') void loadDeviceHints()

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

export const analyticsCategories = [
  { id: 'browsing', label: 'Browsing', detail: 'Pages, games, dates, sections, and filters' },
  { id: 'plays', label: 'Plays and replays', detail: 'Shot details and replays you open' },
  { id: 'sharing', label: 'Sharing and links', detail: 'Shares, shot chart exports, share codes, and outside links' },
  { id: 'visits', label: 'Return visits', detail: 'Whether this browser has been here before, and roughly how long ago' },
  { id: 'device', label: 'Device details', detail: 'Device type and model, system and browser versions, and screen size' },
] as const

export type AnalyticsCategory = (typeof analyticsCategories)[number]['id']

const categoriesKey = 'hockey-analytics-categories-off'
let categoriesInMemory: string | undefined

// A comma separated string, so React sees the same value until something changes
export function categoriesOff(): string {
  try {
    return categoriesInMemory ?? window.localStorage.getItem(categoriesKey) ?? ''
  } catch {
    return categoriesInMemory ?? ''
  }
}

export const categoryEnabled = (category: AnalyticsCategory) => !categoriesOff().split(',').includes(category)

export function setCategoryEnabled(category: AnalyticsCategory, enabled: boolean) {
  const off = new Set(categoriesOff().split(',').filter(Boolean))
  if (enabled) off.delete(category)
  else off.add(category)
  const value = [...off].join(',')
  categoriesInMemory = value
  try {
    window.localStorage.setItem(categoriesKey, value)
    categoriesInMemory = undefined
  } catch {
    // The in-memory preference still applies if the browser blocks storage.
  }
  window.dispatchEvent(new Event(preferenceEvent))
}

function categoryOf(event: string): AnalyticsCategory {
  if (event === 'shot_detail_opened' || event === 'replay_opened' || event === 'replay_failed') return 'plays'
  return /share|export|link/.test(event) ? 'sharing' : 'browsing'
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
  // New or returning and roughly how long since, never who
  const visit = categoryEnabled('visits') ? currentVisit() : null
  capture('$pageview', pathname, { entry, has_tz: hasTz, ...(visit ? { visitor: visit.returning ? 'returning' : 'new', since_last: visit.sinceLast } : {}), $current_url: `https://${productionHost}${pathname}` })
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
  if (isFinalGameState(gameState)) {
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

interface FeedPlay {
  eventId: number
  timeRemaining?: string
  periodDescriptor?: { number?: number; periodType?: string }
  typeDescKey?: string
  details?: {
    eventOwnerTeamId?: number
    awayScore?: number
    homeScore?: number
    scoringPlayerId?: number
    shootingPlayerId?: number
    committedByPlayerId?: number
    hittingPlayerId?: number
    winningPlayerId?: number
    playerId?: number
  }
}

interface FeedPlayer {
  playerId: number
  teamId: number
  firstName?: { default?: string }
  lastName?: { default?: string }
  sweaterNumber?: number
}

/** Which play, in which game, a shot detail or replay belongs to */
export interface PlayRef {
  surface: 'shot_chart' | 'timeline'
  game: {
    id: number
    gameDate: string
    awayTeam: { id?: number; abbrev: string }
    homeTeam: { id?: number; abbrev: string }
    plays?: unknown[]
    rosterSpots?: unknown[]
  }
  eventType: string
  period: number
  eventId: number
}

export type PlayEvent = 'shot_detail_opened' | 'replay_opened' | 'replay_failed' | 'play_shared' | 'play_link_opened'

const playLabels: Record<PlayEvent, string> = {
  shot_detail_opened: 'Shot detail',
  replay_opened: 'Replay',
  replay_failed: 'Replay failed',
  play_shared: 'Shared play',
  play_link_opened: 'Opened play link',
}

type PlayDetails = Partial<{
  team: string
  player: string
  sweater_number: number
  time_remaining: string
  away_score: number
  home_score: number
}>

/** Team, player, clock and score for a play, from the public NHL feed. Missing values are left out. */
export function playDetails({ game, eventId }: Pick<PlayRef, 'game' | 'eventId'>): PlayDetails {
  const plays = (game.plays ?? []) as FeedPlay[]
  const index = plays.findIndex((p) => p.eventId === eventId)
  if (index < 0) return {}
  const play = plays[index]
  const d = play.details ?? {}
  const playerId =
    d.scoringPlayerId ?? d.shootingPlayerId ?? d.committedByPlayerId ?? d.hittingPlayerId ?? d.winningPlayerId ?? d.playerId
  const player = ((game.rosterSpots ?? []) as FeedPlayer[]).find((p) => p.playerId === playerId)
  const teamId = player?.teamId ?? d.eventOwnerTeamId
  const team = [game.awayTeam, game.homeTeam].find((t) => t.id !== undefined && t.id === teamId)
  const name = [player?.firstName?.default, player?.lastName?.default].filter(Boolean).join(' ')
  // Goals carry the score including themselves. Other plays take it from the last goal before them.
  const scored = plays.slice(0, index + 1).findLast((p) => p.details?.awayScore !== undefined)

  return {
    ...(team ? { team: team.abbrev } : {}),
    ...(name ? { player: name } : {}),
    ...(player?.sweaterNumber !== undefined ? { sweater_number: player.sweaterNumber } : {}),
    ...(play.timeRemaining ? { time_remaining: play.timeRemaining } : {}),
    away_score: scored?.details?.awayScore ?? 0,
    home_score: scored?.details?.homeScore ?? 0,
  }
}

export function capturePlayEvent(event: PlayEvent, ref: PlayRef, extra: { method?: 'share_sheet' | 'copied'; replay?: boolean } = {}) {
  const { surface, game, eventType, period, eventId } = ref
  const { id, gameDate, awayTeam, homeTeam } = game
  const details = playDetails(ref)
  const { team, player, time_remaining: time, away_score: away, home_score: home } = details
  const periodType = ((game.plays ?? []) as FeedPlay[]).find((p) => p.eventId === eventId)?.periodDescriptor?.periodType
  const what = [[team, eventType].filter(Boolean).join(' '), player].filter(Boolean).join(', ')
  const when = [time, periodName({ number: period, periodType })].filter(Boolean).join(' - ')
  const score = away === undefined ? '' : ` - ${awayTeam.abbrev} ${away} / ${homeTeam.abbrev} ${home}`

  capture(event, '/', {
    surface,
    ...extra,
    event_type: eventType,
    period,
    event_id: eventId,
    game_id: id,
    game_date: gameDate,
    away: awayTeam.abbrev,
    home: homeTeam.abbrev,
    ...details,
    $screen_name: `${gameDate.replaceAll('-', '.')} ${awayTeam.abbrev} @ ${homeTeam.abbrev} (#${id}) - ${playLabels[event]}: ${what} (${when})${score}`,
  })
}

type GameRef = Pick<PlayRef['game'], 'id' | 'gameDate' | 'awayTeam' | 'homeTeam'>

function gameProperties({ id, gameDate, awayTeam, homeTeam }: GameRef, what: string) {
  return {
    game_id: id,
    game_date: gameDate,
    away: awayTeam.abbrev,
    home: homeTeam.abbrev,
    $screen_name: `${gameDate.replaceAll('-', '.')} ${awayTeam.abbrev} @ ${homeTeam.abbrev} (#${id}) - ${what}`,
  }
}

export interface FilterChange {
  surface: PlayRef['surface']
  filter: 'team' | 'period' | 'result' | 'event_type'
  /** A team abbreviation, period number, feed code, or `all` / `none` */
  value: string
  /** For checkboxes and toggles */
  enabled?: boolean
}

export function captureFilterChanged(game: GameRef, { surface, filter, value, enabled }: FilterChange) {
  const state = enabled === undefined ? value : `${value} ${enabled ? 'on' : 'off'}`
  capture('filter_changed', '/', {
    surface,
    filter,
    value,
    ...(enabled === undefined ? {} : { enabled }),
    ...gameProperties(game, `Filter: ${surface} ${filter} ${state}`),
  })
}

export type Section = 'header' | 'goalies' | 'shot_chart' | 'statistics' | 'timeline'

/** Where a game is, from the feed's state */
function gameStage(state?: string): 'before' | 'during' | 'final' | undefined {
  if (!state) return undefined
  if (state === 'FUT' || state === 'PRE') return 'before'
  return state === 'OFF' || state === 'FINAL' ? 'final' : 'during'
}

export function captureSectionViewed(game: GameRef & { gameState?: string }, section: Section) {
  const stage = gameStage(game.gameState)
  capture('section_viewed', '/', { section, ...(stage ? { stage } : {}), ...gameProperties(game, `Section: ${section}`) })
}

export function captureGameShared(game: GameRef, method: 'share_sheet' | 'copied') {
  capture('game_shared', '/', { method, ...gameProperties(game, `Shared: ${method === 'copied' ? 'link copied' : 'share sheet'}`) })
}

/** The chart's filters at export time: a team abbreviation, a period number, and feed codes */
export interface ChartView {
  team: string
  period: string
  shots: string
}

export function captureShotChartPreviewed(game: GameRef, view: ChartView) {
  capture('shot_chart_export_previewed', '/', { ...view, ...gameProperties(game, 'Shot chart export preview') })
}

export function captureShotChartExported(game: GameRef, choice: ChartView & { format: 'svg' | 'png' | 'jpg'; scorebug: 'small' | 'large'; legend: boolean; stats: boolean; method: 'share_sheet' | 'download' }) {
  capture('shot_chart_exported', '/', {
    ...choice,
    ...gameProperties(game, `Exported shot chart: ${choice.format.toUpperCase()}, ${choice.scorebug} scorebug`),
  })
}

export function captureViewShared(game: GameRef, surface: PlayRef['surface'], method: 'share_sheet' | 'copied') {
  capture('view_shared', '/', { surface, method, ...gameProperties(game, `Shared view: ${surface}`) })
}

export function captureViewLinkOpened(game: GameRef, surface: PlayRef['surface']) {
  capture('view_link_opened', '/', { surface, ...gameProperties(game, `Opened view link: ${surface}`) })
}

/** Only the kind of feedback, never its words or the sender */
export function captureFeedbackSent(kind: 'bug' | 'feature' | 'feedback' | 'other', from: 'settings' | 'contact_page') {
  capture('feedback_sent', '/', { kind, from, $screen_name: `Feedback sent: ${kind}` })
}

/** One name per button, so the dashboard can compare where people ask */
export const SIGNUP_PLACES = ['header', 'home', 'under_chart', 'under_stats', 'sidebar_top', 'sidebar_bottom', 'footer', 'settings', 'whats_new'] as const
export type SignupPlace = (typeof SIGNUP_PLACES)[number]

/** Counts the signup being opened. Who signs up stays with Flodesk */
export function captureUpdatesOpened(place: SignupPlace) {
  capture('updates_opened', '/', { place, $screen_name: `Updates signup opened: ${place}` })
}

export type PromoPlace = 'home' | 'whats_new'

export function capturePromoVideo(action: 'played' | 'finished', place: PromoPlace) {
  capture('promo_video', '/', { action, place, $screen_name: `Promo video ${action}: ${place}` })
}

export function captureWhatsNewTry(release: string) {
  capture('whats_new_try', '/whats-new', { release, $screen_name: `What's new try: ${release}` })
}

export function captureWelcomeBack(action: 'shown' | 'opened' | 'dismissed') {
  capture('welcome_back', '/', { action, $screen_name: `Welcome back: ${action}` })
}

const linkTargets: Record<string, 'nhl' | 'sploosh' | 'github'> = {
  'www.nhl.com': 'nhl',
  'www.sploosh.ai': 'sploosh',
  'sploosh.ai': 'sploosh',
  'github.com': 'github',
}

// How each destination reads in URL / Screen
const linkNames = { nhl: 'NHL', sploosh: 'Sploosh.AI', github: 'GitHub' }

/** Reports a followed link by what it is, never its address. Unknown destinations send nothing. */
export function captureLink(href: string, qrCode: boolean) {
  let url: URL
  try {
    url = new URL(href)
  } catch {
    return
  }
  const target = linkTargets[url.hostname]
  if (target) {
    capture('outbound_link_opened', '/', { target, qr_code: qrCode, $screen_name: `Link: ${linkNames[target]}` })
    return
  }
  // A share QR code opens this app, at a game or at its front page
  if (!qrCode || url.hostname !== productionHost) return
  const id = Number(url.searchParams.get('gameId'))
  const kind = id ? 'game' : 'app'
  capture('share_qr_opened', '/', { kind, ...(id ? { game_id: id } : {}), $screen_name: `Share QR: ${kind}${id ? ` #${id}` : ''}` })
}

export type UpdateNoticeEvent = 'update_notice_shown' | 'update_notice_refreshed' | 'update_notice_dismissed' | 'update_notice_opened'

export function captureUpdateNotice(event: UpdateNoticeEvent, from: string, to: string, changes = 0) {
  capture(event, '/', { from_version: from, to_version: to, changes, $screen_name: `New version ${to}: ${event.replace('update_notice_', '')}` })
}

export function captureNhlRateLimited(endpoint: 'play_by_play' | 'game_center', automaticRetry: boolean) {
  capture('nhl_rate_limited', '/', { endpoint, automatic_retry: automaticRetry })
}

/** A browser driven by a test or a script is not a visitor */
const automated = () => navigator.webdriver === true || /HeadlessChrome/.test(navigator.userAgent ?? '')

function capture(
  event: 'nhl_rate_limited' | UpdateNoticeEvent | '$pageview' | 'game_viewed' | 'date_changed' | 'filter_changed' | 'section_viewed' | 'game_shared' | 'welcome_back' | 'whats_new_try' | 'promo_video' | 'updates_opened' | 'feedback_sent' | 'view_shared' | 'view_link_opened' | 'shot_chart_exported' | 'shot_chart_export_previewed' | 'outbound_link_opened' | 'share_qr_opened' | PlayEvent,
  pathname: string,
  properties: Record<string, string | number | boolean>,
) {
  const token = process.env.NEXT_PUBLIC_HOCKEY_POSTHOG_TOKEN
  if (!token || window.location.hostname !== productionHost || optedOut() || navigator.doNotTrack === '1') return
  if (automated()) return

  if (!categoryEnabled(categoryOf(event))) return
  const device = categoryEnabled('device')
    ? {
        ...deviceKind(navigator.userAgent ?? '', navigator.maxTouchPoints),
        ...deviceDetails(navigator.userAgent ?? ''),
        ...(window.screen ? { $screen_width: window.screen.width, $screen_height: window.screen.height } : {}),
      }
    : {}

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
        ...device,
        $pathname: pathname,
        // So reports can tell tabs still running old code apart
        app_version: getVersionInfo().version,
        $host: productionHost,
        $process_person_profile: false,
      },
    }),
  }).catch(() => {
    // The app works independently of analytics delivery.
  })
}
