import { formatScorebugFinalStatus, formatScorebugLiveStatus } from '@/lib/utils/formatters'
import type { NHLEdgeGame, NHLEdgePlay, NHLEdgeTeam } from '@/lib/api/nhl-edge/types/nhl-edge'

type ShareTeam = Pick<NHLEdgeTeam, 'id' | 'abbrev' | 'record' | 'score' | 'sog'> & Partial<Pick<NHLEdgeTeam, 'logo'>>

export type ShareGame = {
  gameState: string
  gameDate?: string
  awayTeam: ShareTeam
  homeTeam: ShareTeam
  plays: (Pick<NHLEdgePlay, 'typeDescKey' | 'details'> & {
    periodDescriptor?: { number: number }
    timeRemaining?: string
  })[]
} & Partial<Pick<NHLEdgeGame, 'periodDescriptor' | 'period' | 'clock' | 'startTimeUTC' | 'specialEvent' | 'venue' | 'venueLocation' | 'neutralSite'>>

export function getShareGameId(value: string | string[] | null | undefined) {
  return typeof value === 'string' && /^\d{10}$/.test(value) ? value : null
}

export function getShareGameStatus(game: ShareGame) {
  if (game.gameState === 'OFF' || game.gameState === 'FINAL') {
    return formatScorebugFinalStatus(game.periodDescriptor)
  }
  if (game.gameState === 'LIVE' || game.gameState === 'CRIT') {
    return formatScorebugLiveStatus(game)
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
