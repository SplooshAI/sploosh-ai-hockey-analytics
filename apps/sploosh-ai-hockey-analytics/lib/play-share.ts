import { goalTags, rinkSpot, runningScores, runningShots, type PlayLike } from '@/lib/utils/event-view'
import { describeEvent, EVENT_NAMES, sentence } from '@/lib/utils/describe-play'
import { formatPeriodLabel } from '@/lib/utils/formatters'

export const getSharePlayId = (value: string | string[] | null | undefined) =>
  typeof value === 'string' && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : null

interface FeedPlay extends PlayLike {
  timeRemaining?: string
  details?: PlayLike['details'] & Record<string, any>
}

interface FeedTeam {
  id: number
  abbrev: string
  placeName?: { default?: string }
  commonName?: { default?: string }
}

export const teamFullName = (team: FeedTeam) => [team.placeName?.default, team.commonName?.default].filter(Boolean).join(' ') || team.abbrev

/** `Friday, November 27, 2026` for a feed date, which has no time zone to shift it */
export function longDate(gameDate: string | undefined) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(gameDate ?? '')) return undefined
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(`${gameDate}T00:00:00Z`))
}

export interface ShareFeed {
  gameType?: number
  awayTeam: FeedTeam
  homeTeam: FeedTeam
  plays: unknown[]
  rosterSpots?: unknown[]
}

/** Everything a share card or link preview says about one play, from the public NHL feed */
export function playSummary(game: ShareFeed, eventId: number) {
  const plays = game.plays as FeedPlay[]
  const play = plays.find((p) => p.eventId === eventId)
  if (!play?.typeDescKey) return null

  const type = play.typeDescKey
  const details = play.details ?? {}
  const teamId = details.eventOwnerTeamId
  const isAway = teamId === game.awayTeam.id
  const team = teamId ? (isAway ? game.awayTeam : game.homeTeam) : undefined
  const playerId = type === 'goal' ? details.scoringPlayerId : type === 'penalty' ? details.committedByPlayerId
    : details.shootingPlayerId ?? details.hittingPlayerId ?? details.winningPlayerId ?? details.playerId
  const { title, lines } = describeEvent({ type, playerId, details }, game.rosterSpots ?? [])
  const shootout = play.periodDescriptor?.periodType === 'SO'
  const kind = EVENT_NAMES[type] ?? sentence(type)
  const tags = type === 'goal'
    ? goalTags(play, isAway).map((tag) => tag.label)
    : type === 'penalty' && details.duration ? [`${details.duration} min`] : []

  return {
    type,
    kind,
    side: team ? (isAway ? 'away' as const : 'home' as const) : null,
    team: team?.abbrev,
    title,
    lines,
    tags,
    score: runningScores(plays).get(eventId) ?? { away: 0, home: 0 },
    sog: runningShots(plays, game.awayTeam.id, game.homeTeam.id).get(eventId) ?? { away: 0, home: 0 },
    period: shootout ? 'Shootout' : formatPeriodLabel(play.periodDescriptor?.number ?? 1, game),
    clock: shootout ? undefined : play.timeRemaining,
    spot: rinkSpot(play, !isAway),
    replay: type === 'goal' && Boolean(details.highlightClip),
    headline: [team?.abbrev, kind.toLowerCase(), title && `by ${title}`].filter(Boolean).join(' '),
  }
}

export type PlaySummary = NonNullable<ReturnType<typeof playSummary>>
