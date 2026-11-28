import type { NHLEdgeGame, NHLEdgePlay, NHLEdgeTeam } from '@/lib/api/nhl-edge/types/nhl-edge'

type ShareTeam = Pick<NHLEdgeTeam, 'id' | 'abbrev' | 'record' | 'score' | 'sog'> & Partial<Pick<NHLEdgeTeam, 'logo'>>

export type ShareGame = {
  gameState: string
  gameDate?: string
  awayTeam: ShareTeam
  homeTeam: ShareTeam
  plays: Pick<NHLEdgePlay, 'typeDescKey' | 'details'>[]
} & Partial<Pick<NHLEdgeGame, 'periodDescriptor' | 'clock' | 'startTimeUTC' | 'specialEvent' | 'venue' | 'venueLocation' | 'neutralSite'>>

export function getShareGameId(value: string | string[] | null | undefined) {
  return typeof value === 'string' && /^\d{10}$/.test(value) ? value : null
}

export function getShareGameStatus(game: ShareGame) {
  const period = game.periodDescriptor?.number
  const periodType = game.periodDescriptor?.periodType
  const suffix = periodType === 'OT' || periodType === 'SO' ? periodType : null

  if (game.gameState === 'OFF' || game.gameState === 'FINAL') {
    return suffix ? `Final / ${suffix}` : 'Final'
  }
  if (game.gameState === 'LIVE' || game.gameState === 'CRIT') {
    const label = suffix ?? (period ? `Period ${period}` : 'Live')
    if (game.clock?.inIntermission) return `${label} intermission`
    return game.clock?.timeRemaining ? `${label} · ${game.clock.timeRemaining}` : label
  }

  const start = new Date(game.startTimeUTC ?? '')
  if (Number.isNaN(start.getTime())) return 'Puck drop pending'
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(start)
}

export function getShareShots(game: ShareGame) {
  return game.plays.flatMap((play) => {
    if (play.typeDescKey !== 'goal' && play.typeDescKey !== 'shot-on-goal') return []
    const { xCoord, yCoord, eventOwnerTeamId } = play.details ?? {}
    if (typeof xCoord !== 'number' || !Number.isFinite(xCoord) || Math.abs(xCoord) > 100 ||
        typeof yCoord !== 'number' || !Number.isFinite(yCoord) || Math.abs(yCoord) > 42.5) return []

    const side: 'away' | 'home' | null = eventOwnerTeamId === game.awayTeam.id ? 'away' :
      eventOwnerTeamId === game.homeTeam.id ? 'home' : null
    return side ? [{ x: xCoord, y: yCoord, side, goal: play.typeDescKey === 'goal' }] : []
  })
}
