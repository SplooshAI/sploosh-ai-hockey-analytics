import type { RinkSpot, ZoomLevel } from '@/lib/utils/event-view'
import { goalStarPolygons, type GoalSide } from '@/lib/utils/goal-star'
import { getGoalStarPoints } from '@/lib/utils/shot-chart-utils'

// viewBox and shape of each zoom level, with the attacked net on the left
export const RINK_VIEWS: Record<ZoomLevel, { box: string; ratio: string; label: string }> = {
  crease: { box: '-96 -14 28 28', ratio: '28 / 28', label: 'Crease' },
  'net-front': { box: '-96 -20 42 40', ratio: '42 / 40', label: 'Net front' },
  zone: { box: '-100 -43 76 86', ratio: '76 / 86', label: 'Attacking zone' },
  full: { box: '-100 -43 200 86', ratio: '200 / 86', label: 'Full rink' },
  // Penalty views reach past the boards, where players often take them
  'left-end': { box: '-103 -47 82 94', ratio: '82 / 94', label: 'End zone' },
  neutral: { box: '-41 -47 82 94', ratio: '82 / 94', label: 'Neutral zone' },
  'right-end': { box: '21 -47 82 94', ratio: '82 / 94', label: 'End zone' },
}

// Markers grow less than the ice does when zoomed in
const MARKER_SCALE: Record<ZoomLevel, number> = { crease: 0.3, 'net-front': 0.45, zone: 0.8, full: 1.2, 'left-end': 0.9, neutral: 0.9, 'right-end': 0.9 }

// Painted details in feet from center ice, matching the full shot chart's markings
const END_DOTS = [-69, 69].flatMap((x) => [-22, 22].map((y) => [x, y]))
const NEUTRAL_DOTS = [-20, 20].flatMap((x) => [-22, 22].map((y) => [x, y]))
// Two hash marks above and below each end zone circle
const HASH_MARKS = END_DOTS.map(([x, y]) =>
  [-2.83, 2.83].map((dx) => `M${x + dx} ${y - 14.8}v-2M${x + dx} ${y + 14.8}v2`).join(''),
).join('')
// The four L-shaped lineup marks around each end zone dot
const LINEUP_MARKS = END_DOTS.map(([x, y]) =>
  [-1, 1].flatMap((sx) => [-1, 1].map((sy) => `M${x + sx * 6} ${y + sy * 0.83}H${x + sx * 2}v${sy * 3}`)).join(''),
).join('')

/**
 * The ice, the shot line, and the marker. A plain list of SVG shapes, so the app and the share
 * image renderer (which draws no <text> or nested components) can both use it.
 */
export function rinkShapes(spot: RinkSpot, isGoal: boolean, color?: string, side?: GoalSide) {
  const k = MARKER_SCALE[spot.zoom]
  const shot = spot.distance !== undefined
  const teamStar = isGoal && color && side ? goalStarPolygons(spot.x, spot.y, 6 * k, side, color) : null

  return [
    <rect key="ice" x="-99.5" y="-42" width="199" height="84" rx="27" fill="#f4f9fc" stroke="#6f8fa8" strokeWidth="0.8" />,
    <path key="center" d="M0 -42V42" stroke="#d0343c" strokeWidth="1" />,
    <path key="blue" d="M-25 -42V42M25 -42V42" stroke="#2a63c9" strokeWidth="1" />,
    <circle key="center-circle" cx="0" cy="0" r="15" fill="none" stroke="#2a63c9" strokeWidth="0.4" />,
    <path key="goal-lines" d="M-89 -37V37M89 -37V37" stroke="#d0343c" strokeWidth="0.4" />,
    ...[-69, 69].flatMap((cx) =>
      [-22, 22].map((cy) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="15" fill="none" stroke="#d0343c" strokeWidth="0.4" opacity="0.6" />),
    ),
    <path key="hash-marks" d={HASH_MARKS} fill="none" stroke="#d0343c" strokeWidth="0.3" opacity="0.6" />,
    <path key="lineup-marks" d={LINEUP_MARKS} fill="none" stroke="#d0343c" strokeWidth="0.3" opacity="0.6" />,
    ...END_DOTS.map(([x, y]) => <circle key={`dot${x},${y}`} data-mark="end-dot" cx={x} cy={y} r="1" fill="#d0343c" />),
    ...NEUTRAL_DOTS.map(([x, y]) => <circle key={`dot${x},${y}`} data-mark="neutral-dot" cx={x} cy={y} r="1" fill="#d0343c" />),
    <circle key="center-dot" data-mark="center-dot" cx="0" cy="0" r="0.6" fill="#2a63c9" />,
    <path key="referee-crease" data-mark="referee-crease" d="M-10 42A10 10 0 0 1 10 42" fill="none" stroke="#d0343c" strokeWidth="0.3" />,
    // Where the goalie may play the puck behind the net
    <path key="trapezoid" data-mark="trapezoid" d="M-89 -11L-99.5 -14M-89 11L-99.5 14M89 -11L99.5 -14M89 11L99.5 14" stroke="#d0343c" strokeWidth="0.3" />,
    <path key="creases" data-mark="creases" d="M-89 -4H-84.5A6 6 0 0 1 -84.5 4H-89Z M89 -4H84.5A6 6 0 0 0 84.5 4H89Z" fill="#bfe0f7" stroke="#d0343c" strokeWidth="0.3" />,
    <path key="nets" d="M-92.4 -3h3.4v6h-3.4z M89 -3h3.4v6H89z" fill="#fff" stroke="#d0343c" strokeWidth="0.5" />,
    ...(shot ? [<path key="shot-line" d={`M${spot.x} ${spot.y}L-89 0`} stroke="#00838f" strokeWidth={1.1 * k} strokeDasharray={`${3 * k} ${2 * k}`} />] : []),
    ...(teamStar ?? [
      <circle key="marker" cx={spot.x} cy={spot.y} r={5 * k} fill={isGoal ? '#fff' : color ?? '#facc15'} stroke={isGoal ? color ?? '#d0343c' : '#111'} strokeWidth={1.1 * k} />,
      ...(isGoal ? [<polygon key="star" points={getGoalStarPoints(spot.x, spot.y, 4.3 * k)} fill="#f5b700" stroke="#111" strokeWidth={0.35 * k} />] : []),
    ]),
  ]
}

export function MiniRink({ spot, isGoal, color, side }: { spot: RinkSpot; isGoal: boolean; color?: string; side?: GoalSide }) {
  const { box, ratio, label } = RINK_VIEWS[spot.zoom]
  const description = spot.distance !== undefined ? `${label} view, ${spot.distance} feet from the net`
    : spot.zoom !== 'full' ? `${spot.area ?? label} view, where it happened` : 'Where it happened on the rink'

  const [, , w, h] = box.split(' ').map(Number)

  return (
    <svg
      viewBox={box}
      // The box keeps the view's own shape, at most 10rem tall: a wider box shows extra ice on one side
      style={{ aspectRatio: ratio, width: `min(100%, ${((10 * w) / h).toFixed(2)}rem)` }}
      role="img"
      aria-label={description}
      data-zoom={spot.zoom}
      className="h-auto rounded-lg"
    >
      {rinkShapes(spot, isGoal, color, side)}
    </svg>
  )
}
