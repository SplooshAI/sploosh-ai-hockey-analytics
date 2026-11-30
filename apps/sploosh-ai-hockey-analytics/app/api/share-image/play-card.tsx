import { SITE } from '@/lib/constants'
import { RINK_VIEWS, rinkShapes } from '@/components/features/game-timeline/mini-rink'
import type { PlaySummary } from '@/lib/play-share'
import type { ZoomLevel } from '@/lib/utils/event-view'

interface PlayCardProps {
  play: PlaySummary
  away: { abbrev: string; logo: string | null; color: string }
  home: { abbrev: string; logo: string | null; color: string }
  /** `Seattle Kraken vs Edmonton Oilers` */
  matchup: string
  /** Arena and city, when the feed has them */
  arena?: string
  city?: string
  /** The long date and the NHL game ID */
  details: string
  mascot: string | null
}

/** The largest drawing of a view that fits beside the play details */
export function rinkSize(zoom: ZoomLevel) {
  const [, , w, h] = RINK_VIEWS[zoom].box.split(' ').map(Number)
  const scale = Math.min(RINK_MAX_WIDTH / w, RINK_MAX_HEIGHT / h)
  return { width: Math.round(w * scale), height: Math.round(h * scale) }
}

const RINK_MAX_WIDTH = 340
const RINK_MAX_HEIGHT = 330

/** The 1200x630 social card for one play */
export function PlayCard({ play, away, home, matchup, arena, city, details, mascot }: PlayCardProps) {
  const color = play.side === 'home' ? home.color : play.side === 'away' ? away.color : '#334155'
  const spot = play.spot
  const rink = spot ? rinkSize(spot.zoom) : null
  const caption = !spot ? undefined
    : spot.distance !== undefined ? `${RINK_VIEWS[spot.zoom].label} · ${spot.distance} ft`
    : spot.area ? [play.team, spot.area.toLowerCase()].filter(Boolean).join(' ') : undefined
  // The same score bug as the game card, so the two read as one family
  // Worded as on the game card: `1ST PERIOD - 11:28`
  const period = /^\d(st|nd|rd|th)$/i.test(play.period) ? `${play.period} Period` : play.period
  const status = play.clock ? `${period} - ${play.clock}` : period
  const side = (team: PlayCardProps['away'], score: number, shots: number, reverse = false) => (
    <div style={{ display: 'flex', flexDirection: reverse ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', width: 380, height: 132, padding: '0 28px', backgroundColor: team.color }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 90, height: 90, borderRadius: 45, backgroundColor: '#fff', color: '#334155', fontSize: 24, fontWeight: 700 }}>
        {team.logo ? <img src={team.logo} width={80} height={80} alt="" style={{ objectFit: 'contain' }} /> : team.abbrev}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
        <span style={{ fontSize: 44, fontWeight: 900 }}>{team.abbrev}</span>
        <span style={{ fontSize: 22, fontWeight: 700 }}>{`${shots} SOG`}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', width: 100, fontSize: 80, fontWeight: 900 }}>{score}</div>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', backgroundColor: '#0b1220', color: '#fff' }}>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {side(away, play.score.away, play.sog.away)}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, width: 440, height: 132, padding: '0 12px', backgroundColor: '#020617', textAlign: 'center' }}>
          <span style={{ fontSize: status.length > 18 ? 27 : 34, fontWeight: 900, textTransform: 'uppercase' }}>{status}</span>
          {arena && <span style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.15 }}>{arena}</span>}
          {city && <span style={{ fontSize: 18, color: '#dbe6f2', lineHeight: 1.15 }}>{city}</span>}
        </div>
        {side(home, play.score.home, play.sog.home, true)}
      </div>

      <div style={{ display: 'flex', flexGrow: 1, alignItems: 'center', justifyContent: 'space-between', paddingLeft: 48, borderLeft: `18px solid ${color}` }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: spot ? 700 : 1060 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 40, fontWeight: 900, letterSpacing: 3, color: '#bae6fd', textTransform: 'uppercase' }}>
              {[play.kind, play.team].filter(Boolean).join(' · ')}
            </span>
            {play.tags.map((tag) => (
              <span key={tag} style={{ fontSize: 24, fontWeight: 800, padding: '4px 14px', borderRadius: 8, backgroundColor: color, textTransform: 'uppercase' }}>{tag}</span>
            ))}
          </div>
          {play.title && <span style={{ fontSize: 62, fontWeight: 900, lineHeight: 1.1 }}>{play.title}</span>}
          {play.lines.map((line) => (
            <span key={line} style={{ fontSize: 30, color: '#dbe6f2' }}>{line}</span>
          ))}
          {play.replay && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, alignSelf: 'flex-start', marginTop: 10, padding: '12px 26px', borderRadius: 40, backgroundColor: '#fff', color: '#0f172a', fontSize: 28, fontWeight: 800 }}>
              <svg width="24" height="24" viewBox="0 0 24 24"><polygon points="5,3 21,12 5,21" fill="#dc2626" /></svg>
              Watch the replay
            </div>
          )}
        </div>
        {spot && rink && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, width: 380 }}>
            <svg width={rink.width} height={rink.height} viewBox={RINK_VIEWS[spot.zoom].box}>
              {rinkShapes(spot, play.type === 'goal', color)}
            </svg>
            {caption && <span style={{ fontSize: 24, fontWeight: 700, color: '#dbe6f2' }}>{caption}</span>}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 118, padding: '0 40px', backgroundColor: '#f8fafc', color: '#0f172a' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {mascot && <img src={mascot} width={46} height={41} alt="" />}
          <span style={{ fontSize: 28, fontWeight: 800, whiteSpace: 'nowrap' }}>{SITE.name}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
          <span style={{ fontSize: 26, fontWeight: 800 }}>{matchup}</span>
          <span style={{ fontSize: 19, color: '#475569' }}>{details}</span>
        </div>
      </div>
    </div>
  )
}
