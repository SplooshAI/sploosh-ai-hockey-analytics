import type { RinkSpot, ZoomLevel } from '@/lib/utils/event-view'

// viewBox and shape of each zoom level, with the attacked net on the left
const VIEWS: Record<ZoomLevel, { box: string; ratio: string; label: string }> = {
  crease: { box: '-96 -14 28 28', ratio: '28 / 28', label: 'Crease' },
  'net-front': { box: '-96 -20 42 40', ratio: '42 / 40', label: 'Net front' },
  zone: { box: '-100 -43 76 86', ratio: '76 / 86', label: 'Attacking zone' },
  full: { box: '-100 -43 200 86', ratio: '200 / 86', label: 'Full rink' },
}

export function MiniRink({ spot, isGoal }: { spot: RinkSpot; isGoal: boolean }) {
  const { box, ratio, label } = VIEWS[spot.zoom]
  // Markers grow less than the ice does when zoomed in
  const k = { crease: 0.3, 'net-front': 0.45, zone: 0.8, full: 1.2 }[spot.zoom]
  const shot = spot.distance !== undefined
  const description = shot ? `${label} view, ${spot.distance} feet from the net` : 'Where it happened on the rink'

  return (
    <svg
      viewBox={box}
      style={{ aspectRatio: ratio }}
      role="img"
      aria-label={description}
      data-zoom={spot.zoom}
      className="h-auto max-h-40 w-full max-w-full rounded-lg"
    >
      <rect x="-99.5" y="-42" width="199" height="84" rx="27" fill="#f4f9fc" stroke="#6f8fa8" strokeWidth="0.8" />
      <path d="M0 -42V42" stroke="#d0343c" strokeWidth="1" />
      <path d="M-25 -42V42M25 -42V42" stroke="#2a63c9" strokeWidth="1" />
      <circle r="15" fill="none" stroke="#2a63c9" strokeWidth="0.4" />
      <path d="M-89 -37V37M89 -37V37" stroke="#d0343c" strokeWidth="0.4" />
      {[-69, 69].map((cx) =>
        [-22, 22].map((cy) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="15" fill="none" stroke="#d0343c" strokeWidth="0.4" opacity="0.6" />),
      )}
      <path d="M-89 -6A6 6 0 0 1 -89 6Z M89 -6A6 6 0 0 0 89 6Z" fill="#bfe0f7" stroke="#d0343c" strokeWidth="0.3" />
      <path d="M-92.4 -3h3.4v6h-3.4z M89 -3h3.4v6H89z" fill="#fff" stroke="#d0343c" strokeWidth="0.5" />
      {shot && <path d={`M${spot.x} ${spot.y}L-89 0`} stroke="#00838f" strokeWidth={1.1 * k} strokeDasharray={`${3 * k} ${2 * k}`} />}
      <circle cx={spot.x} cy={spot.y} r={5 * k} fill={isGoal ? '#fff' : '#facc15'} stroke={isGoal ? '#d0343c' : '#111'} strokeWidth={1.1 * k} />
      {isGoal && (
        <text x={spot.x} y={spot.y + 3 * k} fontSize={9 * k} textAnchor="middle" fill="#f5b700" stroke="#111" strokeWidth={0.35 * k}>
          ★
        </text>
      )}
    </svg>
  )
}
