// A link that keeps a game's shot chart or play-by-play filters. Only known values are read back.
import { getGameShareUrl } from './share-url'

export type ViewSurface = 'shot_chart' | 'timeline'
export const SHOT_RESULTS = ['goal', 'shot-on-goal', 'missed-shot', 'blocked-shot'] as const
export type ShotResult = (typeof SHOT_RESULTS)[number]

export interface ViewFilters {
  /** A team abbreviation, shot chart only */
  team?: string
  period?: number
  /** Shot results on the chart, or event types in the play-by-play. Empty means none are ticked */
  show: string[]
}

const section = { shot_chart: 'chart', timeline: 'plays' } as const

export function getViewShareUrl(gameId: number, surface: ViewSurface, { team, period, show }: ViewFilters): string {
  const params = new URLSearchParams({ view: section[surface] })
  if (team) params.set('team', team)
  if (period) params.set('period', String(period))
  params.set('show', show.join(','))
  return `${getGameShareUrl(gameId)}&${params.toString().replace(/%2C/g, ',')}`
}

/** The filters a link asks for, only on its own game and its own section */
export function readViewLink(search: string, gameId: number, surface: ViewSurface): ViewFilters | null {
  const params = new URLSearchParams(search)
  if (Number(params.get('gameId')) !== gameId || params.get('view') !== section[surface]) return null
  const team = params.get('team') ?? ''
  const period = Number(params.get('period'))
  return {
    ...(/^[A-Z]{3}$/.test(team) ? { team } : {}),
    ...(Number.isInteger(period) && period > 0 && period < 20 ? { period } : {}),
    show: (params.get('show') ?? '').split(',').filter((value) => /^[a-z-]{1,30}$/.test(value)),
  }
}

export const VIEW_PARAMS = ['view', 'team', 'period', 'show']
