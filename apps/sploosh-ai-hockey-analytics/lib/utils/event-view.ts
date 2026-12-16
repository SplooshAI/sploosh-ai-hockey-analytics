// How a play is shown on its card: strength, running score, and how close to zoom on the rink.

export interface PlayLike {
  eventId: number
  typeDescKey?: string
  situationCode?: string
  periodDescriptor?: { number?: number; periodType?: string }
  homeTeamDefendingSide?: string
  details?: {
    xCoord?: number
    yCoord?: number
    eventOwnerTeamId?: number
    zoneCode?: string
    awayScore?: number
    homeScore?: number
  }
}

export interface Tag {
  label: string
  color: string
}

/**
 * Strength and period tags for a goal. The situation code reads away goalie, away skaters,
 * home skaters, home goalie. A pulled goalie wins over the skater count, so an empty net
 * goal is never called a power play.
 */
export function goalTags(play: PlayLike, scoringTeamIsAway: boolean): Tag[] {
  if (play.periodDescriptor?.periodType === 'SO') return [{ label: 'Shootout', color: 'bg-violet-600' }]

  const tags: Tag[] = []
  const code = play.situationCode ?? ''
  if (/^\d{4}$/.test(code)) {
    const [awayGoalie, awaySkaters, homeSkaters, homeGoalie] = code.split('').map(Number)
    const [ours, theirs] = scoringTeamIsAway ? [awaySkaters, homeSkaters] : [homeSkaters, awaySkaters]
    const [ourGoalie, theirGoalie] = scoringTeamIsAway ? [awayGoalie, homeGoalie] : [homeGoalie, awayGoalie]
    // One shooter against one goalie and nobody else
    if (awaySkaters + homeSkaters === 1) tags.push({ label: 'Penalty shot', color: 'bg-violet-600' })
    else if (!theirGoalie) tags.push({ label: 'Empty net', color: 'bg-cyan-600' })
    else if (!ourGoalie) tags.push({ label: 'Extra attacker', color: 'bg-green-600' })
    else if (ours > theirs) tags.push({ label: 'Power play', color: 'bg-orange-500' })
    else if (ours < theirs) tags.push({ label: 'Shorthanded', color: 'bg-blue-500' })
  }
  if (play.periodDescriptor?.periodType === 'OT') tags.push({ label: 'Overtime', color: 'bg-violet-600' })
  return tags
}

/** Skaters on the ice from the scoring team's side, such as 5v4 */
export function skaterCounts(situationCode: string | undefined, teamIsAway: boolean): string | undefined {
  if (!/^\d{4}$/.test(situationCode ?? '')) return undefined
  const [, away, home] = situationCode!.split('').map(Number)
  return teamIsAway ? `${away}v${home}` : `${home}v${away}`
}

/** Degrees off straight in front of the attacked net, which a RinkSpot keeps on the left */
export function shotAngle(spot: { x: number; y: number }): number {
  return Math.round(Math.atan2(Math.abs(spot.y), Math.abs(spot.x + NET_X)) * (1800 / Math.PI)) / 10
}

/** The score after each play, including a goal's own. Shootout attempts leave it tied. */
export function runningScores(plays: PlayLike[]): Map<number, { away: number; home: number }> {
  const scores = new Map<number, { away: number; home: number }>()
  let current = { away: 0, home: 0 }
  for (const play of plays) {
    const { awayScore, homeScore } = play.details ?? {}
    if (play.periodDescriptor?.periodType !== 'SO' && awayScore !== undefined && homeScore !== undefined) {
      current = { away: awayScore, home: homeScore }
    }
    scores.set(play.eventId, current)
  }
  return scores
}

/** Shots on goal after each play, a goal's own included. Shootout attempts do not count. */
export function runningShots(
  plays: { eventId: number; typeDescKey?: string; periodDescriptor?: { periodType?: string }; details?: { eventOwnerTeamId?: number } }[],
  awayId: number,
  homeId: number
): Map<number, { away: number; home: number }> {
  const shots = new Map<number, { away: number; home: number }>()
  let current = { away: 0, home: 0 }
  for (const play of plays) {
    const teamId = play.details?.eventOwnerTeamId
    if (play.periodDescriptor?.periodType !== 'SO' && (play.typeDescKey === 'goal' || play.typeDescKey === 'shot-on-goal')) {
      if (teamId === awayId) current = { ...current, away: current.away + 1 }
      if (teamId === homeId) current = { ...current, home: current.home + 1 }
    }
    shots.set(play.eventId, current)
  }
  return shots
}

export type ZoomLevel = 'crease' | 'net-front' | 'zone' | 'full' | 'left-end' | 'neutral' | 'right-end'

/** Feet from the middle of the goal line */
export const NET_X = 89

export function zoomForDistance(feet: number): ZoomLevel {
  if (feet < 10) return 'crease'
  if (feet < 20) return 'net-front'
  return feet <= 60 ? 'zone' : 'full'
}

const SHOTS = new Set(['goal', 'shot-on-goal', 'missed-shot'])

export interface RinkSpot {
  x: number
  y: number
  zoom: ZoomLevel
  /** Feet to the net, for shots only */
  distance?: number
  /** Whose end of the ice, from the penalized team's side, for penalties only */
  area?: string
}

const AREAS: Record<string, string> = { O: 'Offensive zone', D: 'Defensive zone', N: 'Neutral zone' }
const BLUE_LINE_X = 25

/**
 * Where to mark a play on a rink drawn with y downwards. Shots are turned so the attacked net is
 * always on the left; the feed says which side the home team defends, so a long shot from the
 * shooter's own end stays long. A penalty
 * zooms to the zone it was called in, left and right as the feed has them, and other plays are
 * marked where they happened on the full rink.
 */
export function rinkSpot(play: PlayLike, shootingTeamIsHome: boolean): RinkSpot | undefined {
  const { xCoord, yCoord } = play.details ?? {}
  if (xCoord === undefined || yCoord === undefined) return undefined
  if (play.typeDescKey === 'penalty') {
    const zoom = Math.abs(xCoord) <= BLUE_LINE_X ? 'neutral' : xCoord < 0 ? 'left-end' : 'right-end'
    return { x: xCoord, y: -yCoord, zoom, area: AREAS[play.details?.zoneCode ?? ''] }
  }
  if (!SHOTS.has(play.typeDescKey ?? '')) return { x: xCoord, y: -yCoord, zoom: 'full' }

  let attacksRight: boolean
  if (play.homeTeamDefendingSide) attacksRight = (play.homeTeamDefendingSide === 'left') === shootingTeamIsHome
  else attacksRight = xCoord > 0
  // Half a turn, so left and right wings keep their sides
  const x = attacksRight ? -xCoord : xCoord
  const y = attacksRight ? yCoord : -yCoord
  const distance = Math.round(Math.hypot(x + NET_X, y))
  return { x, y, distance, zoom: zoomForDistance(distance) }
}
