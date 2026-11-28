import { RINK_OUTLINE, RinkMarkings, SHOT_CHART_MARKINGS_OPACITY } from '@/components/features/hockey-rink/nhl-edge-hockey-rink/rink-markings'
import { getGoalStarPoints, transformCoordinates } from '@/lib/utils/shot-chart-utils'
import type { PlaySummary } from '@/lib/play-share'

interface PlayCardProps {
  play: PlaySummary
  away: { abbrev: string; logo: string | null; color: string }
  home: { abbrev: string; logo: string | null; color: string }
  /** `Seattle Kraken vs Edmonton Oilers` */
  matchup: string
  /** Arena and city, when the feed has them */
  venue?: string
  /** The long date and the NHL game ID */
  details: string
  wordmark: string | null
}

/** The 1200x630 social card for one play */
export function PlayCard({ play, away, home, matchup, venue, details, wordmark }: PlayCardProps) {
  const color = play.side === 'home' ? home.color : play.side === 'away' ? away.color : '#334155'
  // A rink spot measures y downwards and the shot chart's transform takes it upwards, as the feed does
  const spot = play.spot ? transformCoordinates(play.spot.x, -play.spot.y) : null

  const side = (team: PlayCardProps['away'], score: number, reverse = false) => (
    <div style={{ display: 'flex', flexDirection: reverse ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between', width: 400, height: 118, padding: '0 28px', backgroundColor: team.color }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 86, height: 86, borderRadius: 43, backgroundColor: '#fff', color: '#334155', fontSize: 24, fontWeight: 700 }}>
        {team.logo ? <img src={team.logo} width={76} height={76} alt="" style={{ objectFit: 'contain' }} /> : team.abbrev}
      </div>
      <span style={{ fontSize: 46, fontWeight: 900 }}>{team.abbrev}</span>
      <span style={{ fontSize: 80, fontWeight: 900 }}>{score}</span>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', backgroundColor: '#0b1220', color: '#fff' }}>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {side(away, play.score.away)}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: 400, height: 118, backgroundColor: '#020617' }}>
          <span style={{ fontSize: 30, fontWeight: 700, color: '#bae6fd', textTransform: 'uppercase' }}>{play.period}</span>
          {play.clock && <span style={{ fontSize: 50, fontWeight: 900 }}>{play.clock}</span>}
        </div>
        {side(home, play.score.home, true)}
      </div>

      <div style={{ display: 'flex', flexGrow: 1, alignItems: 'center', justifyContent: 'space-between', padding: '0 48px', borderLeft: `18px solid ${color}` }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: spot ? 620 : 1060 }}>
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
        {spot && (
          <svg width="460" height="221" viewBox="-130 -130 2660 1280">
            <path d={RINK_OUTLINE} fill="#fff" stroke="#666" strokeWidth={4} />
            {RinkMarkings({ opacity: SHOT_CHART_MARKINGS_OPACITY })}
            <circle cx={spot.cx} cy={spot.cy} r={110} fill={color} fillOpacity={0.25} stroke={color} strokeWidth={14} />
            {play.type === 'goal'
              ? <polygon points={getGoalStarPoints(spot.cx, spot.cy, 70)} fill={color} stroke="#fff" strokeWidth="10" />
              : <circle cx={spot.cx} cy={spot.cy} r={38} fill={color} stroke="#fff" strokeWidth={8} />}
          </svg>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 118, padding: '0 40px', backgroundColor: '#f8fafc', color: '#0f172a' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {wordmark ? <img src={wordmark} width={150} height={42} alt="Sploosh.AI" /> : <span style={{ fontSize: 28, fontWeight: 800 }}>Sploosh.AI</span>}
          <span style={{ fontSize: 24, fontWeight: 800 }}>Hockey Analytics</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
          <span style={{ fontSize: 26, fontWeight: 800 }}>{matchup}</span>
          {venue && <span style={{ fontSize: 21, fontWeight: 700, color: '#1e293b' }}>{venue}</span>}
          <span style={{ fontSize: 19, color: '#475569' }}>{details}</span>
        </div>
      </div>
    </div>
  )
}
