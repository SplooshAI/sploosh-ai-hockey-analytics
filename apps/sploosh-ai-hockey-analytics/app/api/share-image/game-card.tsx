import { BrandRibbon } from './brand-ribbon'
import { RINK_OUTLINE, RinkMarkings, SHOT_CHART_MARKINGS_OPACITY } from '@/components/features/hockey-rink/nhl-edge-hockey-rink/rink-markings'
import { goalStarPolygons } from '@/lib/utils/goal-star'
import { getGoalStarPoints, transformCoordinates } from '@/lib/utils/shot-chart-utils'

interface GameCardTeam {
  abbrev: string
  logo: string | null
  color: string
  score?: number
  /** Shots on goal, or the record before puck drop */
  note?: string
}

interface GameCardProps {
  away: GameCardTeam
  home: GameCardTeam
  status: string
  statusColor: string
  /** Shows the dot beside a clock that is running */
  running: boolean
  pregame: boolean
  venue?: string
  venueCity?: string
  shots: { x: number; y: number; side: 'away' | 'home'; goal: boolean }[]
  /** A special game's banner, above the score */
  event?: { label: string; artwork: string | null; accent: string; text: string }
  mascot: string | null
  zamboni: string | null
  mock?: boolean
}

const RINK_VIEW = { width: 2430, height: 1080 }

/** The rink takes all the room between the score and the footer */
export function gameRinkSize(hasEvent: boolean) {
  const height = hasEvent ? 316 : 408
  return { width: Math.round(height * RINK_VIEW.width / RINK_VIEW.height), height }
}

/** The 1200x630 social card for a game: score bug, shot chart, name */
export function GameCard({ away, home, status, statusColor, running, pregame, venue, venueCity, shots, event, mascot, zamboni, mock }: GameCardProps) {
  const rink = gameRinkSize(Boolean(event))
  const palette = { away: away.color, home: home.color }

  const side = (team: GameCardTeam, reverse = false) => (
    <div style={{ display: 'flex', flexDirection: reverse ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', width: 380, height: 132, padding: '0 28px', backgroundColor: team.color }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 90, height: 90, borderRadius: 45, backgroundColor: '#fff', color: '#334155', fontSize: 24, fontWeight: 700 }}>
        {team.logo ? <img src={team.logo} width={80} height={80} alt="" style={{ objectFit: 'contain' }} /> : team.abbrev}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
        <span style={{ fontSize: 44, fontWeight: 900 }}>{team.abbrev}</span>
        {team.note && <span style={{ fontSize: 22, fontWeight: 700 }}>{team.note}</span>}
      </div>
      {!pregame && <div style={{ display: 'flex', justifyContent: 'center', width: 100, fontSize: 80, fontWeight: 900 }}>{team.score ?? '–'}</div>}
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', backgroundColor: '#0b1220', color: '#fff' }}>
      {event && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 92, backgroundColor: event.artwork ? '#fff' : event.accent, borderBottom: `5px solid ${event.accent}`, color: event.text, fontSize: 38, fontWeight: 900, letterSpacing: 4 }}>
          {event.artwork ? <img src={event.artwork} width={620} height={76} alt={event.label} style={{ objectFit: 'contain' }} /> : event.label.toUpperCase()}
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {side(away)}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, width: 440, height: 132, padding: '0 12px', backgroundColor: '#020617', textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: pregame ? 25 : status.length > 18 ? 27 : 34, fontWeight: 900, textTransform: 'uppercase', color: statusColor }}>
            {running && <div style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: '#4ade80' }} />}
            {status}
          </div>
          {venue && <span style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.15 }}>{venue}</span>}
          {venueCity && <span style={{ fontSize: 18, color: '#dbe6f2', lineHeight: 1.15 }}>{venueCity}</span>}
        </div>
        {side(home, true)}
      </div>

      <div style={{ display: 'flex', position: 'relative', flexGrow: 1, alignItems: 'center', justifyContent: 'center' }}>
        {mock && <div style={{ display: 'flex', position: 'absolute', top: 8, left: 20, fontSize: 16, letterSpacing: 2 }}>LIVE MOCK</div>}
        <svg width={rink.width} height={rink.height} viewBox={`-15 -24 ${RINK_VIEW.width} ${RINK_VIEW.height}`}>
          <path d={RINK_OUTLINE} fill="#fff" stroke="#666" strokeWidth={4} />
          {mascot && !zamboni && <image href={mascot} x={1000} y={310} width={400} height={358} />}
          {RinkMarkings({ opacity: SHOT_CHART_MARKINGS_OPACITY })}
          {shots.filter((shot) => !shot.goal).map((shot, index) => {
            const { cx, cy } = transformCoordinates(shot.x, shot.y)
            return <circle key={index} cx={cx} cy={cy} r={22} fill={palette[shot.side]} />
          })}
          {shots.filter((shot) => shot.goal).flatMap((shot, index) => {
            const { cx, cy } = transformCoordinates(shot.x, shot.y)
            return goalStarPolygons(cx, cy, 60, shot.side, palette[shot.side], index)
          })}
        </svg>
        {zamboni && <img src={zamboni} width={380} height={238} alt="" style={{ position: 'absolute', left: 410, top: (rink.height + (event ? 0 : 8) - 238) / 2, objectFit: 'contain' }} />}
        {/* The legend sits beside the rink, clear of the corner X covers with the page title */}
        {shots.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', top: 0, bottom: 0, left: 24, justifyContent: 'center', gap: 22, fontSize: 25, fontWeight: 700 }}>
            {(['away', 'home'] as const).map((side) => (
              <div key={side} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 20, height: 20, borderRadius: 10, border: '2px solid #fff', backgroundColor: palette[side] }} />
                <svg width="28" height="28" viewBox="0 0 28 28">{goalStarPolygons(14, 14, 12, side, palette[side])}</svg>
                {side === 'away' ? away.abbrev : home.abbrev}
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <svg width="24" height="24" viewBox="0 0 24 24"><polygon points={getGoalStarPoints(12, 12, 11)} fill="#fff" /></svg>
              Goal
            </div>
          </div>
        )}
      </div>

      <BrandRibbon away={away.color} home={home.color} mascot={mascot} />
    </div>
  )
}
