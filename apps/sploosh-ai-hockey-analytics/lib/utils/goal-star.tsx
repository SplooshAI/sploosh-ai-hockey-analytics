import { getGoalStarPoints } from '@/lib/utils/shot-chart-utils'

export type GoalSide = 'away' | 'home'

/** Goal stars dress like the sweaters: home is solid team color, away is white with team color trim */
export function goalStarStyle(side: GoalSide, color: string, radius: number) {
  const home = side === 'home'
  const trimWidth = radius * (home ? 0.08 : 0.2)
  return {
    fill: home ? color : '#ffffff',
    trim: color,
    trimWidth,
    /** A dark edge under the trim, so the star stands out from the ice and from dots of its own color */
    edge: '#111827',
    edgeWidth: trimWidth + radius * 0.16,
  }
}

/** A plain pair of polygons, so the app and the share image renderer can both draw it */
export function goalStarPolygons(cx: number, cy: number, radius: number, side: GoalSide, color: string, key: string | number = 'goal') {
  const points = getGoalStarPoints(cx, cy, radius)
  const style = goalStarStyle(side, color, radius)
  return [
    <polygon key={`${key}-edge`} points={points} fill="none" stroke={style.edge} strokeWidth={style.edgeWidth} strokeLinejoin="round" />,
    <polygon key={`${key}-star`} data-testid="goal-star" data-side={side} points={points} fill={style.fill} stroke={style.trim} strokeWidth={style.trimWidth} strokeLinejoin="round" />,
  ]
}
