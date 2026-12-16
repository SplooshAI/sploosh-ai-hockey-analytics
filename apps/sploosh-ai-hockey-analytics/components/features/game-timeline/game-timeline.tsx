'use client'

import React, { useMemo, useState } from 'react'
import { Clock, AlertTriangle, Play, Target, Shield, XCircle, Circle, Users, Zap, StopCircle } from 'lucide-react'
import { formatPeriodLabel } from '@/lib/utils/formatters'
import { goalTags, rinkSpot, runningScores, runningShots, shotAngle, skaterCounts } from '@/lib/utils/event-view'
import { MiniRink } from './mini-rink'
import { scorebugColors } from '@/lib/utils/scorebug-style'
import { describeEvent, EVENT_NAMES, getPlayerName, sentence } from '@/lib/utils/describe-play'
import { EventScorebug } from './event-scorebug'
import { excludeShootoutAttempts } from '@/lib/utils/shootout'
import Image from 'next/image'
import { RedLightIcon } from './red-light-icon'
import { VideoOverlay } from '../shot-chart/video-overlay'
import { captureFilterChanged, capturePlayEvent, captureViewLinkOpened, type FilterChange, type PlayRef } from '@/lib/analytics'
import { useSectionView } from '@/components/shared/analytics'
import { SharePlayButton } from '@/components/shared/share-play/share-play-button'
import { ShareViewButton } from '@/components/shared/share-play/share-view-button'
import { readViewLink } from '@/lib/view-link'
import { linkedPlayId, linkWantsReplay } from '@/lib/share-url'
import { useGoalieShifts } from '../goalies/use-goalie-shifts'
import { goalieChanges, timeLeft, type GoalieChange } from '@/lib/utils/goalies'
import { ReplayComingSoon } from '@/components/shared/replay-coming-soon/replay-coming-soon'
import { replayPending } from '@/lib/utils/replay-pending'

interface GameTimelineProps {
   
  gameData: any
  className?: string
}

interface TimelineEvent {
  eventId: number
  type: string // Dynamic event type from typeDescKey
  period: number
  timeInPeriod: string
  timeRemaining: string
  teamId: number
  playerId?: number
  situationCode?: string
  highlightClipId?: number
  periodType?: string
  homeTeamDefendingSide?: string
  details: Record<string, any>  
}

function parseTimelineEvents(gameData: any): TimelineEvent[] {  
  const plays = excludeShootoutAttempts(gameData).plays || []
  const events: TimelineEvent[] = []

  plays.forEach((play: any) => {  
    // Skip plays without a typeDescKey
    if (!play.typeDescKey) return

    // Parse all event types dynamically
    const event: TimelineEvent = {
      eventId: play.eventId,
      type: play.typeDescKey,
      period: play.periodDescriptor?.number || 1,
      timeInPeriod: play.timeInPeriod,
      timeRemaining: play.timeRemaining,
      teamId: play.details?.eventOwnerTeamId,
      situationCode: play.situationCode,
      highlightClipId: play.details?.highlightClip,
      periodType: play.periodDescriptor?.periodType,
      homeTeamDefendingSide: play.homeTeamDefendingSide,
      details: play.details || {},
    }

    // Set primary playerId based on event type
    if (play.typeDescKey === 'goal') {
      event.playerId = play.details?.scoringPlayerId
    } else if (play.typeDescKey === 'penalty') {
      event.playerId = play.details?.committedByPlayerId
    } else if (play.typeDescKey === 'shot-on-goal' || play.typeDescKey === 'missed-shot') {
      event.playerId = play.details?.shootingPlayerId
    } else if (play.typeDescKey === 'hit') {
      event.playerId = play.details?.hittingPlayerId
    } else if (play.typeDescKey === 'faceoff') {
      event.playerId = play.details?.winningPlayerId
    } else if (play.typeDescKey === 'takeaway' || play.typeDescKey === 'giveaway') {
      event.playerId = play.details?.playerId
    } else if (play.typeDescKey === 'blocked-shot') {
      event.playerId = play.details?.blockingPlayerId
    }

    events.push(event)
  })

  return events.sort((a, b) => {
    if (a.period !== b.period) return a.period - b.period
    // Sort by time in period (convert MM:SS to seconds)
    const aSeconds = a.timeInPeriod.split(':').reduce((acc, time) => (60 * acc) + +time, 0)
    const bSeconds = b.timeInPeriod.split(':').reduce((acc, time) => (60 * acc) + +time, 0)
    return aSeconds - bSeconds
  })
}

/** The feed has no goalie change play, so one is made from the goalies' shifts, ahead of the faceoff it precedes */
function withGoalieChanges(events: TimelineEvent[], changes: GoalieChange[], gameType?: number): TimelineEvent[] {
  const seconds = (time: string) => time.split(':').reduce((total, part) => 60 * total + +part, 0)
  const all = [...events]
  for (const change of changes) {
    const after = all.findIndex((e) => e.period > change.period
      || (e.period === change.period && (seconds(e.timeInPeriod) > seconds(change.time)
        || (seconds(e.timeInPeriod) === seconds(change.time) && e.type === 'faceoff'))))
    all.splice(after < 0 ? all.length : after, 0, {
      // Negative, so it never meets one of the feed's ids
      eventId: -(change.goalie.playerId * 10_000 + (change.period - 1) * 1200 + seconds(change.time)),
      type: 'goalie-change',
      period: change.period,
      periodType: change.period > 3 ? 'OT' : 'REG',
      timeInPeriod: change.time,
      timeRemaining: timeLeft(change.period, change.time, gameType),
      teamId: change.teamId,
      playerId: change.goalie.playerId,
      details: { replaces: change.replaces.name, firstShot: change.firstShot },
    })
  }
  return all
}

// Helper function to get icon and color for event type
function getEventTypeConfig(type: string): { icon: React.ReactNode; color: string; bgColor: string; label: string } {
  const iconSize = 16
  const configs: Record<string, { icon: React.ReactNode; color: string; bgColor: string; label: string }> = {
    'goal': { icon: <RedLightIcon size={iconSize} />, color: 'text-red-500', bgColor: 'bg-red-500', label: 'Goals' },
    'penalty': { icon: <AlertTriangle className="h-4 w-4" />, color: 'text-yellow-500', bgColor: 'bg-yellow-500', label: 'Penalties' },
    'shot-on-goal': { icon: <Target className="h-4 w-4" />, color: 'text-blue-500', bgColor: 'bg-blue-500', label: 'Shots on Goal' },
    'missed-shot': { icon: <XCircle className="h-4 w-4" />, color: 'text-gray-500', bgColor: 'bg-gray-500', label: 'Missed Shots' },
    'blocked-shot': { icon: <Shield className="h-4 w-4" />, color: 'text-purple-500', bgColor: 'bg-purple-500', label: 'Blocked Shots' },
    'hit': { icon: <Zap className="h-4 w-4" />, color: 'text-orange-500', bgColor: 'bg-orange-500', label: 'Hits' },
    'faceoff': { icon: <Circle className="h-4 w-4" />, color: 'text-cyan-500', bgColor: 'bg-cyan-500', label: 'Faceoffs' },
    'takeaway': { icon: <Users className="h-4 w-4" />, color: 'text-green-500', bgColor: 'bg-green-500', label: 'Takeaways' },
    'giveaway': { icon: <Users className="h-4 w-4" />, color: 'text-pink-500', bgColor: 'bg-pink-500', label: 'Giveaways' },
    'goalie-change': { icon: <span aria-hidden="true">🥅</span>, color: 'text-teal-500', bgColor: 'bg-teal-600', label: 'Goalie Changes' },
    'stoppage': { icon: <StopCircle className="h-4 w-4" />, color: 'text-slate-500', bgColor: 'bg-slate-500', label: 'Stoppages' },
  }
  
  return configs[type] || { 
    icon: <Circle className="h-4 w-4" />, 
    color: 'text-muted-foreground', 
    bgColor: 'bg-muted', 
    label: type.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') 
  }
}

const ACCENTS: Record<string, string> = {
  goal: 'border-l-red-600',
  penalty: 'border-l-yellow-500',
  'shot-on-goal': 'border-l-blue-500',
  'blocked-shot': 'border-l-purple-500',
  hit: 'border-l-orange-500',
  faceoff: 'border-l-cyan-500',
  takeaway: 'border-l-green-500',
  giveaway: 'border-l-pink-500',
  'goalie-change': 'border-l-teal-400',
}

function EventCard({ event, score, shots, gameData, rosterSpots, onReplay, linked, dimmed, onShowAll }: {
  /** True for the play a shared link points at */
  linked?: boolean
  /** True for the other plays while one is linked */
  dimmed?: boolean
  onShowAll?: () => void
  event: TimelineEvent
  score: { away: number; home: number }
  shots: { away: number; home: number }
  gameData: any
  rosterSpots: any[]
  onReplay: (overlay: { url: string; playerName: string; teamAbbrev?: string; play: PlayRef }) => void
}) {
  const isAway = event.teamId === gameData.awayTeam?.id
  const team = event.teamId ? (isAway ? gameData.awayTeam : gameData.homeTeam) : undefined
  const logo = team?.logo || team?.darkLogo
  const isGoal = event.type === 'goal'
  const shootout = event.periodType === 'SO'
  const spot = rinkSpot(
    { eventId: event.eventId, typeDescKey: event.type, homeTeamDefendingSide: event.homeTeamDefendingSide, details: event.details },
    !isAway,
  )
  const tags = isGoal
    ? goalTags({ eventId: event.eventId, situationCode: event.situationCode, periodDescriptor: { periodType: event.periodType } }, isAway)
    : event.type === 'penalty' && event.details.duration
      ? [{ label: `${event.details.duration} min`, color: 'bg-yellow-600' }]
      : []
  const isChange = event.type === 'goalie-change'
  const { title, lines } = isChange
    ? { title: getPlayerName(event.playerId!, rosterSpots), lines: [`Replaces ${event.details.replaces}`] }
    : describeEvent(event, rosterSpots)
  const kind = EVENT_NAMES[event.type] ?? sentence(event.type)
  // The same facts the shot chart shows for a goal
  const headshot: string | undefined = isGoal || isChange ? rosterSpots.find((p) => p.playerId === (isChange ? event.playerId : event.details.scoringPlayerId))?.headshot : undefined
  const goalie = isGoal && event.details.goalieInNetId ? getPlayerName(event.details.goalieInNetId, rosterSpots) : undefined
  // One line for each assist, in order, as the shot chart lists them
  const assists = isGoal
    ? [event.details.assist1PlayerId, event.details.assist2PlayerId].filter(Boolean).map((id: number) => getPlayerName(id, rosterSpots))
    : []
  const elapsed = `${event.timeInPeriod} elapsed${event.details.firstShot ? ', first shot faced' : ''}`
  // A goal's numbers read as labeled columns, other plays as one quiet line
  const stats = isGoal
    ? [
        { label: 'Distance', value: spot?.distance !== undefined ? `${spot.distance} ft` : undefined },
        { label: 'Angle', value: spot?.distance !== undefined ? `${shotAngle(spot)}°` : undefined },
        { label: 'Skaters', value: shootout ? undefined : skaterCounts(event.situationCode, isAway) },
        { label: 'Elapsed', value: event.timeInPeriod },
      ].filter((stat) => stat.value)
    : []
  const playRef: PlayRef = { surface: 'timeline', game: gameData, eventType: event.type, period: event.period, eventId: event.eventId }

  return (
    <article
      id={`play-${event.eventId}`}
      data-event-type={event.type}
      data-linked={linked || undefined}
      className={`@container ${linked ? 'ring-4 ring-amber-400 ring-offset-4 ring-offset-background shadow-[0_0_32px_8px_rgba(251,191,36,0.55)]' : ''} ${dimmed ? 'opacity-40' : ''} scroll-mt-24 transition-opacity rounded-xl border-l-8 bg-linear-to-br from-[#0b1d33] to-[#123a5c] p-3 text-white shadow-sm sm:p-4 ${ACCENTS[event.type] ?? 'border-l-slate-500'}`}
    >
      {linked && (
        <div className="-mx-3 -mt-3 mb-3 flex items-center justify-between gap-2 rounded-tr-lg bg-amber-400 pl-3 text-slate-900 sm:-mx-4 sm:-mt-4 sm:pl-4">
          <p className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wide min-[360px]:text-sm">★ Shared with you</p>
          <button type="button" onClick={onShowAll} className="min-h-11 whitespace-nowrap px-3 text-xs font-bold underline min-[360px]:text-sm">
            Show all
          </button>
        </div>
      )}
      {/* A narrow card centers the score on its own row, a wide one keeps it far right for scanning */}
      <div className="flex flex-col gap-2 @lg:flex-row @lg:flex-wrap @lg:items-center @lg:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {logo && (
            <span className="relative h-8 w-8 shrink-0">
              <Image src={logo} alt={team.abbrev} fill className="object-contain" />
            </span>
          )}
          <span className="text-xs font-extrabold uppercase tracking-wide text-sky-200">
            {kind}{team?.abbrev ? ` · ${team.abbrev}` : ''}
          </span>
          {tags.map((tag) => (
            <span key={tag.label} className={`rounded px-2 py-0.5 text-xs font-bold uppercase text-white ${tag.color}`}>
              {tag.label}
            </span>
          ))}
        </div>
        <div data-testid="event-score" className="flex justify-center @lg:ml-auto">
          <EventScorebug
            away={gameData.awayTeam}
            home={gameData.homeTeam}
            score={score}
            notes={{ away: `${shots.away} SOG`, home: `${shots.home} SOG` }}
            period={shootout ? 'Shootout' : formatPeriodLabel(event.period, gameData)}
            clock={shootout ? undefined : event.timeRemaining}
          />
        </div>
      </div>

      {/* The rink keeps the left edge, and everything about the play lines up beside it */}
      <div className="mt-3 flex flex-col gap-3 @3xl:flex-row @3xl:items-end @3xl:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-3 @sm:flex-row @sm:items-center @sm:gap-4">
        {spot && (
          <div className="flex w-full shrink-0 justify-center @sm:w-36 @sm:justify-start @xl:w-44">
            <MiniRink
              spot={spot}
              isGoal={isGoal}
              side={team ? (isAway ? 'away' : 'home') : undefined}
              color={team ? scorebugColors(gameData.awayTeam?.abbrev, gameData.homeTeam?.abbrev)[isAway ? 'away' : 'home'] : undefined}
            />
          </div>
        )}
          <div className="min-w-0 flex-1">
            {/* Only the name shares its row with the picture, so the lines below get the full width */}
            <div className="flex items-center gap-3">
              {headshot && (
                <Image src={headshot} alt="" width={56} height={56} unoptimized className="h-10 w-10 shrink-0 rounded-full border-2 border-white/30 bg-white/10 object-cover @xl:h-14 @xl:w-14" />
              )}
              {title && <p className="wrap-break-word min-w-0 text-balance text-lg font-extrabold leading-tight @xl:text-xl">{title}</p>}
            </div>
            {lines.map((text) => (assists.length && text.startsWith('Assists:')
              ? (
                <ul key={text} aria-label="Assists" className="mt-2 space-y-0.5 text-sm text-sky-100">
                  {assists.map((name, i) => (
                    <li key={`${i}-${name}`} className="flex items-baseline gap-2">
                      <span className="w-6 shrink-0 text-[10px] font-bold uppercase text-sky-200/70">{i ? '2nd' : '1st'}<span className="sr-only"> assist: </span></span>
                      <span className="min-w-0 whitespace-nowrap">{name}</span>
                    </li>
                  ))}
                </ul>
              )
              : <p key={text} className="text-sm text-sky-100">{text}</p>
            ))}
            {goalie && goalie !== 'Unknown' && <p className="mt-2 text-sm text-sky-100">Goalie beaten: <span className="font-bold text-white">{goalie}</span></p>}
            {isGoal ? (
              <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-2">
                {stats.map((stat) => (
                  <div key={stat.label}>
                    <dt className="text-[10px] font-bold uppercase tracking-wide text-sky-200/70">{stat.label}</dt>
                    <dd className="text-sm font-extrabold tabular-nums">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-1 text-xs text-sky-200/80">{spot?.distance !== undefined ? `${spot.distance} ft · ` : ''}{elapsed}</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
        {isGoal && event.highlightClipId && (
          <button
            onClick={() =>
              onReplay({
                url: `https://players.brightcove.net/6415718365001/EXtG1xJ7H_default/index.html?videoId=${event.highlightClipId}`,
                playerName: getPlayerName(event.details.scoringPlayerId, rosterSpots),
                teamAbbrev: team?.abbrev,
                play: playRef,
              })
            }
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-extrabold text-slate-900 transition-colors hover:bg-sky-100"
          >
            <Play className="h-4 w-4 fill-red-600 text-red-600" aria-hidden="true" />
            Watch the replay
          </button>
        )}
        {isGoal && !event.highlightClipId && replayPending(gameData) && (
          <ReplayComingSoon className="shrink-0 text-sky-100" />
        )}
        {/* A goalie change is not one of the feed's plays, so there is no link to it */}
        {!isChange && (
          <SharePlayButton
            play={playRef}
            title={[team?.abbrev, kind.toLowerCase(), title && `by ${title}`].filter(Boolean).join(' ')}
            className="text-sky-100 hover:bg-white/10"
          />
        )}
        </div>
      </div>
    </article>
  )
}

export function GameTimeline({ gameData, className = '' }: GameTimelineProps) {
  const shifts = useGoalieShifts(gameData?.id, gameData?.plays?.length ?? 0)
  const events = useMemo(
    () => withGoalieChanges(parseTimelineEvents(gameData), goalieChanges(gameData, shifts), gameData.gameType),
    [gameData, shifts],
  )
  // From every play, so the score is right whatever the filters hide
  const scores = useMemo(
    () => runningScores(events.map((e) => ({ eventId: e.eventId, periodDescriptor: { periodType: e.periodType }, details: e.details }))),
    [events],
  )
  const shotsOnGoal = useMemo(
    () => runningShots(
      events.map((e) => ({ eventId: e.eventId, typeDescKey: e.type, periodDescriptor: { periodType: e.periodType }, details: e.details })),
      gameData.awayTeam.id,
      gameData.homeTeam.id,
    ),
    [events, gameData.awayTeam.id, gameData.homeTeam.id],
  )
  
  // Load preferences from localStorage
  const loadPreferences = () => {
    if (typeof window === 'undefined') return null
    try {
      const saved = localStorage.getItem('gameTimelinePreferences')
      return saved ? JSON.parse(saved) : null
    } catch (error) {
      console.error('Failed to load game timeline preferences:', error)
      return null
    }
  }

  const savedPrefs = loadPreferences()
  
  // A shared view's filters win over the saved ones, and are not saved over them
  const [linkedView] = useState(() => (typeof window === 'undefined' ? null : readViewLink(window.location.search, gameData.id, 'timeline')))
  const fromLinkRef = React.useRef(Boolean(linkedView))

  const [selectedPeriod, setSelectedPeriod] = useState<number | undefined>(linkedView?.period)
  
  // Get unique event types from the data, sorted alphabetically by label
  const availableEventTypes = useMemo(() => {
    const types = [...new Set(events.map(e => e.type))]
    return types.sort((a, b) => {
      const labelA = getEventTypeConfig(a).label
      const labelB = getEventTypeConfig(b).label
      return labelA.localeCompare(labelB)
    })
  }, [events])
  
  // Check if there are any goals in the game
  const hasGoals = useMemo(() => {
    return events.some(e => e.type === 'goal')
  }, [events])
  
  // Default to showing only goals if goals exist, otherwise show all events
  // Use saved preferences if they exist
  const [selectedEventTypes, setSelectedEventTypes] = useState<string[]>(() => {
    if (linkedView) return linkedView.show
    if (savedPrefs?.selectedEventTypes !== undefined) {
      return savedPrefs.selectedEventTypes
    }
    return hasGoals ? ['goal', 'goalie-change'] : availableEventTypes
  })
  
  const periods = useMemo(() => {
    const uniquePeriods = [...new Set(events.map(e => e.period))].sort((a, b) => a - b)
    return uniquePeriods
  }, [events])

  // Video overlay state
  const [videoOverlay, setVideoOverlay] = useState<{
    url: string
    playerName: string
    teamAbbrev?: string
    play: PlayRef
  } | null>(null)

  // A shared link's play shows, whatever the saved filters say, until the visitor picks a filter
  const [linkedId, setLinkedId] = useState<number | null>(null)
  const openedLinkRef = React.useRef<string | null>(null)
  React.useEffect(() => {
    const eventId = linkedPlayId(window.location.search, gameData.id)
    const play = events.find((e) => e.eventId === eventId)
    const key = `${gameData.id}:${eventId}`
    if (!play || openedLinkRef.current === key) return
    openedLinkRef.current = key
    setLinkedId(play.eventId)
    const ref: PlayRef = { surface: 'timeline', game: gameData, eventType: play.type, period: play.period, eventId: play.eventId }
    const replay = linkWantsReplay(window.location.search) && play.type === 'goal' && Boolean(play.highlightClipId)
    capturePlayEvent('play_link_opened', ref, { replay })
    if (replay) {
      const rosterSpots = gameData.rosterSpots || []
      setVideoOverlay({
        // Browsers only start a video unasked when it starts muted
        url: `https://players.brightcove.net/6415718365001/EXtG1xJ7H_default/index.html?videoId=${play.highlightClipId}&autoplay=muted&playsinline=true`,
        playerName: getPlayerName(play.details.scoringPlayerId, rosterSpots),
        teamAbbrev: [gameData.awayTeam, gameData.homeTeam].find((t) => t?.id === play.teamId)?.abbrev,
        play: ref,
      })
    }
  }, [events, gameData])

  React.useEffect(() => {
    if (linkedId === null) return
    // Waits for the chart and images above to take their places
    const show = () => document.getElementById(`play-${linkedId}`)?.scrollIntoView({ block: 'center' })
    const timers = [600, 2000].map((delay) => setTimeout(show, delay))
    return () => timers.forEach(clearTimeout)
  }, [linkedId])

  // Leaving a shared play shows every period of that kind of play, without saving over the visitor's choices
  const leaveLinkedPlay = React.useCallback(() => {
    const play = events.find((e) => e.eventId === linkedId)
    if (play) {
      fromLinkRef.current = true
      setSelectedPeriod(undefined)
      setSelectedEventTypes([play.type])
    }
    setLinkedId(null)
  }, [events, linkedId])

  // A tap anywhere off the shared play brings the rest back. The replay and other dialogs do not count
  React.useEffect(() => {
    if (linkedId === null) return
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element
      if (!target.isConnected || target.closest(`#play-${linkedId}, [role="dialog"], [data-keeps-link]`)) return
      // A control, such as a filter, does what it says
      if (target.closest('button, a, input, select, label')) setLinkedId(null)
      else leaveLinkedPlay()
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [linkedId, leaveLinkedPlay])

  const filteredEvents = useMemo(() => {
    let filtered = events

    // Filter by period
    if (selectedPeriod !== undefined) {
      filtered = filtered.filter(e => e.period === selectedPeriod)
    }

    // Filter by event type
    if (selectedEventTypes.length > 0) {
      filtered = filtered.filter(e => selectedEventTypes.includes(e.type))
    }

    const linked = events.find(e => e.eventId === linkedId)
    if (linked && !filtered.includes(linked)) {
      filtered = events.filter(e => e === linked || filtered.includes(e))
    }

    return filtered
  }, [events, selectedPeriod, selectedEventTypes, linkedId])

  // Events filtered by period only (for summary stats)
  const periodFilteredEvents = useMemo(() => {
    if (selectedPeriod === undefined) {
      return events
    }
    return events.filter(e => e.period === selectedPeriod)
  }, [events, selectedPeriod])

  const sectionRef = useSectionView<HTMLDivElement>('timeline', gameData)
  const trackFilter = (filter: FilterChange['filter'], value: string, enabled?: boolean) => {
    setLinkedId(null)
    fromLinkRef.current = false
    captureFilterChanged(gameData, { surface: 'timeline', filter, value, enabled })
  }

  const toggleEventType = (type: string) => {
    trackFilter('event_type', type, !selectedEventTypes.includes(type))
    setSelectedEventTypes(prev => 
      prev.includes(type)
        ? prev.filter(t => t !== type)
        : [...prev, type]
    )
  }

  // Save preferences to localStorage whenever selectedEventTypes changes
  React.useEffect(() => {
    if (typeof window === 'undefined' || fromLinkRef.current) return
    
    try {
      const preferences = {
        selectedEventTypes,
      }
      localStorage.setItem('gameTimelinePreferences', JSON.stringify(preferences))
    } catch (error) {
      console.error('Failed to save game timeline preferences:', error)
    }
  }, [selectedEventTypes])

  React.useEffect(() => {
    if (!linkedView) return
    captureViewLinkOpened(gameData, 'timeline')
    const timer = setTimeout(() => document.getElementById('play-by-play')?.scrollIntoView({ block: 'start' }), 600)
    return () => clearTimeout(timer)
  }, [])

  const rosterSpots = gameData.rosterSpots || []

  return (
    <div ref={sectionRef} id="play-by-play" className={`scroll-mt-20 space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Game Timeline</h2>
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {filteredEvents.length} events
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        {/* Period Filter */}
        <div>
          <div className="text-sm font-medium text-muted-foreground mb-2">Period</div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                trackFilter('period', 'all')
                setSelectedPeriod(undefined)
              }}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                selectedPeriod === undefined
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary hover:bg-secondary/80'
              }`}
            >
              All Periods
            </button>
            {periods.map(period => (
              <button
                key={period}
                onClick={() => {
                  trackFilter('period', String(period))
                  setSelectedPeriod(period)
                }}
                className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                  selectedPeriod === period
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary hover:bg-secondary/80'
                }`}
              >
                {formatPeriodLabel(period)}
              </button>
            ))}
          </div>
        </div>

        {/* Event Type Filter - Dynamically Generated */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium text-muted-foreground">Event Type</div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  trackFilter('event_type', 'all', true)
                  setSelectedEventTypes(availableEventTypes)
                }}
                className="px-2 py-1 text-xs rounded-md bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
              >
                Select All
              </button>
              <button
                onClick={() => {
                  trackFilter('event_type', 'all', false)
                  setSelectedEventTypes([])
                }}
                className="px-2 py-1 text-xs rounded-md bg-secondary hover:bg-secondary/80 transition-colors"
              >
                Clear All
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {availableEventTypes.map(eventType => {
              const config = getEventTypeConfig(eventType)
              const count = selectedPeriod !== undefined
                ? events.filter(e => e.type === eventType && e.period === selectedPeriod).length
                : events.filter(e => e.type === eventType).length
              
              return (
                <button
                  key={eventType}
                  onClick={() => toggleEventType(eventType)}
                  className={`px-3 py-1.5 text-sm rounded-md transition-colors flex items-center gap-2 ${
                    selectedEventTypes.includes(eventType)
                      ? `${config.bgColor} text-white`
                      : 'bg-secondary hover:bg-secondary/80'
                  }`}
                >
                  {config.icon}
                  {config.label} ({count})
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <ShareViewButton game={gameData} surface="timeline" filters={() => ({ period: selectedPeriod, show: selectedEventTypes })} />
      </div>

      {/* Timeline */}
      <div className="space-y-4">
        {filteredEvents.length === 0 ? (
          <div className="text-center text-muted-foreground py-8">
            No events to display
          </div>
        ) : (
          filteredEvents.map((event) => (
            <EventCard
              key={event.eventId}
              event={event}
              score={scores.get(event.eventId) ?? { away: 0, home: 0 }}
              shots={shotsOnGoal.get(event.eventId) ?? { away: 0, home: 0 }}
              gameData={gameData}
              rosterSpots={rosterSpots}
              onReplay={setVideoOverlay}
              linked={event.eventId === linkedId}
              dimmed={linkedId !== null && event.eventId !== linkedId}
              onShowAll={leaveLinkedPlay}
            />
          ))
        )}
      </div>

      {/* Summary Stats - Dynamic */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 pt-4 border-t border-border">
        {availableEventTypes.map(eventType => {
          const config = getEventTypeConfig(eventType)
          const count = periodFilteredEvents.filter(e => e.type === eventType).length
          
          return (
            <div key={eventType} className="bg-card rounded-lg p-4 text-center">
              <div className={`text-3xl font-bold ${config.color}`}>
                {count}
              </div>
              <div className="text-sm text-muted-foreground">
                {config.label}
              </div>
            </div>
          )
        })}
      </div>

      {/* Video Overlay */}
      {videoOverlay && (
        <VideoOverlay
          videoUrl={videoOverlay.url}
          playerName={videoOverlay.playerName}
          teamAbbrev={videoOverlay.teamAbbrev}
          play={videoOverlay.play}
          onClose={() => setVideoOverlay(null)}
        />
      )}
    </div>
  )
}
