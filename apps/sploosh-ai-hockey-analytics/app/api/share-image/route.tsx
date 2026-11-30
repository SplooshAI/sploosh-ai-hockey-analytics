import { RINK_OUTLINE, RinkMarkings, SHOT_CHART_MARKINGS_OPACITY } from '@/components/features/hockey-rink/nhl-edge-hockey-rink/rink-markings'
import { getGoalStarPoints, transformCoordinates } from '@/lib/utils/shot-chart-utils'
import { scorebugColors, splitScorebugBackground } from '@/lib/utils/scorebug-style'
import { specialEventTheme, specialGameBadge } from '@/lib/utils/special-game'
import { formatVenueLocation } from '@/lib/utils/venue-location'
import type { NHLEdgeScheduleResponse } from '@/lib/api/nhl-edge/types/nhl-edge'
import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fetchNHLEdge } from '@/lib/api/nhl-edge/server/client'
import { NHL_EDGE_ENDPOINTS } from '@/lib/api/nhl-edge/endpoints'
import { getShareGameId, getShareGameStatus, getShareShots, type ShareGame } from '@/lib/game-share-card'
import { getSharePlayId, longDate, playSummary, teamFullName, type ShareFeed } from '@/lib/play-share'
import { cachedShareImage, FINAL_TTL_MS, LIVE_TTL_MS, TTL_HEADER } from '@/lib/share-image-cache'
import { PlayCard } from './play-card'
import { SITE } from '@/lib/constants'

async function loadNhlArtwork(logo: string | undefined, kind: 'team' | 'event') {
  if (!logo) return null
  try {
    const url = new URL(logo)
    const allowedPath = kind === 'team'
      ? /^\/logos\/(nhl|ntl)\/svg\/[\w-]+\.svg$/i
      : /^\/special_event_season\/(?:[\w-]+\/)*[\w-]+\.(?:svg|png|jpe?g|webp)$/i
    if (url.origin !== 'https://assets.nhle.com' || !allowedPath.test(url.pathname)) return null
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 86400 },
    })
    if (!response.ok) return null
    const extension = url.pathname.split('.').pop()?.toLowerCase()
    const mime = extension === 'svg' ? 'image/svg+xml' : `image/${extension === 'jpg' ? 'jpeg' : extension}`
    return `data:${mime};base64,${Buffer.from(await response.arrayBuffer()).toString('base64')}`
  } catch {
    return null
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const gameId = getShareGameId(url.searchParams.get('gameId'))
  // Development mocks are always drawn fresh
  if (!gameId || url.searchParams.has('mock')) return render(request)
  return cachedShareImage(`${gameId}:${getSharePlayId(url.searchParams.get('event')) ?? ''}`, () => render(request))
}

/** A finished game's card hardly changes, anything else may at any moment */
const lifetime = (state: string | undefined) => String(state === 'OFF' || state === 'FINAL' ? FINAL_TTL_MS : LIVE_TTL_MS)

async function render(request: Request) {
  const url = new URL(request.url)
  const gameId = getShareGameId(url.searchParams.get('gameId'))
  if (!gameId) return new Response('Invalid game ID', { status: 400 })

  let game: ShareGame
  try {
    game = await fetchNHLEdge<ShareGame>(NHL_EDGE_ENDPOINTS.playByPlay(gameId), {
      signal: AbortSignal.timeout(5000),
    })
    if (!game.awayTeam || !game.homeTeam || !Array.isArray(game.plays)) {
      throw new Error('Incomplete NHL game data')
    }
  } catch {
    return Response.redirect(new URL('/opengraph-image', url), 307)
  }

  // A shared play gets its own card. An unknown play falls through to the game's card
  const eventId = getSharePlayId(url.searchParams.get('event'))
  const play = eventId ? playSummary(game as unknown as ShareFeed, eventId) : null
  if (play) {
    const [away, home, wordmarkFile] = await Promise.all([
      loadNhlArtwork(game.awayTeam.logo, 'team'),
      loadNhlArtwork(game.homeTeam.logo, 'team'),
      readFile(path.join(process.cwd(), 'public/sploosh.ai/sploosh-ai-wordmark.png')).catch(() => null),
    ])
    const colors = scorebugColors(game.awayTeam.abbrev, game.homeTeam.abbrev)
    return new ImageResponse(
      <PlayCard
        play={play}
        away={{ abbrev: game.awayTeam.abbrev, logo: away, color: colors.away }}
        home={{ abbrev: game.homeTeam.abbrev, logo: home, color: colors.home }}
        matchup={`${teamFullName((game as unknown as ShareFeed).awayTeam)} vs ${teamFullName((game as unknown as ShareFeed).homeTeam)}`}
        venue={[game.venue?.default, formatVenueLocation(game.venue?.default, game.venueLocation?.default)].filter(Boolean).join(', ') || undefined}
        details={[longDate(game.gameDate), `NHL Game ID ${gameId}`].filter(Boolean).join(' · ')}
        wordmark={wordmarkFile ? `data:image/png;base64,${wordmarkFile.toString('base64')}` : null}
      />,
      { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60', [TTL_HEADER]: lifetime(game.gameState) } },
    )
  }

  const mock = process.env.NODE_ENV === 'development' ? url.searchParams.get('mock') : null
  const intermissionMock = mock === 'intermission'
  const liveMock = mock === 'live' || intermissionMock
  if (liveMock) {
    const plays = game.plays.filter(({ periodDescriptor, timeRemaining }) =>
      periodDescriptor?.number === 1 || (periodDescriptor?.number === 2 && (timeRemaining ?? '') >= (intermissionMock ? '00:00' : '08:42'))
    )
    const snapshotTeam = (team: ShareGame['awayTeam']) => {
      const events = plays.filter((play) => play.details?.eventOwnerTeamId === team.id)
      const score = events.filter((play) => play.typeDescKey === 'goal').length
      const sog = score + events.filter((play) => play.typeDescKey === 'shot-on-goal').length
      return { ...team, score, sog }
    }
    game = {
      ...game,
      plays,
      gameState: 'LIVE',
      clock: { timeRemaining: intermissionMock ? '14:26' : '08:42', inIntermission: intermissionMock },
      periodDescriptor: { number: 2, periodType: 'REG', maxRegulationPeriods: 3 },
      awayTeam: snapshotTeam(game.awayTeam),
      homeTeam: snapshotTeam(game.homeTeam),
    }
  }

  const pregame = game.gameState === 'FUT' || game.gameState === 'PRE'
  const live = game.gameState === 'LIVE' || game.gameState === 'CRIT'
  const zamboni = pregame
    ? await readFile(path.join(process.cwd(), 'public/nhl-edge/nhl-edge-zamboni.png')).catch(() => null)
    : null
  const shots = pregame ? [] : getShareShots(game)
  const teams = [game.awayTeam, game.homeTeam]
  const schedule = game.gameDate && /^\d{4}-\d{2}-\d{2}$/.test(game.gameDate)
    ? fetchNHLEdge<NHLEdgeScheduleResponse>(NHL_EDGE_ENDPOINTS.scores(game.gameDate), {
      signal: AbortSignal.timeout(2500),
    }).then(({ games }) => games.find((entry) => String(entry.id) === gameId)).catch(() => undefined)
    : undefined
  const [awayLogo, homeLogo, mascot, wordmark, scheduleGame] = await Promise.all([
    loadNhlArtwork(game.awayTeam.logo, 'team'),
    loadNhlArtwork(game.homeTeam.logo, 'team'),
    readFile(path.join(process.cwd(), 'public/sploosh.ai/sploosh-ai-character-transparent.png')).catch(() => null),
    readFile(path.join(process.cwd(), 'public/sploosh.ai/sploosh-ai-wordmark.png')).catch(() => null),
    schedule,
  ])
  const mascotSrc = mascot ? `data:image/png;base64,${mascot.toString('base64')}` : null
  const logos = [awayLogo, homeLogo]
  const palette = scorebugColors(game.awayTeam.abbrev, game.homeTeam.abbrev)
  const specialGame = {
    specialEvent: game.specialEvent ?? scheduleGame?.specialEvent,
    neutralSite: game.neutralSite ?? scheduleGame?.neutralSite,
  }
  const eventLabel = specialGameBadge(specialGame)
  const theme = specialEventTheme(specialGame)
  const eventArtwork = await loadNhlArtwork(specialGame.specialEvent?.lightLogoUrl?.default, 'event')
  const venue = game.venue?.default ?? scheduleGame?.venue?.default
  const venueCity = formatVenueLocation(venue, game.venueLocation?.default ?? scheduleGame?.venueLocation?.default)
  const sideArt = shots.length > 0 || Boolean(zamboni)

  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: eventLabel ? 'flex-start' : 'center', width: '100%', height: '100%', padding: eventLabel ? 0 : 54, background: eventLabel ? '#f1f3f6' : `linear-gradient(120deg, ${palette.away}52 0%, #0b1220 36%, #0b1220 64%, ${palette.home}66 100%), linear-gradient(90deg, #0b1220, #0b1220)`, color: '#fff' }}>
        {eventLabel && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, height: 154, backgroundColor: eventArtwork ? '#fff' : theme.accent, borderBottom: eventArtwork ? `6px solid ${theme.accent}` : '2px solid #ffffff55', color: theme.text, fontSize: 46, fontWeight: 900, letterSpacing: 4, padding: '16px 54px', textAlign: 'center' }}>
            {eventArtwork ? <img src={eventArtwork} width={760} height={116} alt={eventLabel} style={{ objectFit: 'contain' }} /> : eventLabel.toUpperCase()}
          </div>
        )}
        {liveMock && <div style={{ display: 'flex', justifyContent: 'center', fontSize: 16, letterSpacing: 2, marginBottom: 10 }}>LIVE MOCK</div>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 36, flexGrow: eventLabel ? 1 : 0, padding: eventLabel ? '24px 54px' : 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', width: sideArt ? 456 : 720, margin: sideArt ? 0 : '0 auto', flexShrink: 0, borderRadius: 58, overflow: 'hidden', border: eventLabel ? '2px solid #c9d1db' : '2px solid #ffffff55' }}>
            <div style={{ display: 'flex', flexDirection: 'column', background: splitScorebugBackground(palette.away, palette.home) }}>
              <div style={{ display: 'flex', padding: '26px 18px 0' }}>
                {teams.map((team, index) => (
                  <div key={team.id} style={{ display: 'flex', justifyContent: 'center', width: '50%', flexDirection: index === 0 ? 'row' : 'row-reverse', gap: 12 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, width: 82 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 66, height: 66, borderRadius: '50%', backgroundColor: '#fff', color: '#334155', fontSize: 20, fontWeight: 700 }}>
                        {logos[index] ? <img src={logos[index]!} width={66} height={66} alt="" style={{ objectFit: 'contain' }} /> : team.abbrev}
                      </div>
                      <span style={{ fontSize: 25, fontWeight: 700 }}>{team.abbrev}</span>
                      {(pregame ? team.record : team.sog != null) && (
                        <span style={{ fontSize: 19 }}>{pregame ? team.record : `${team.sog} SOG`}</span>
                      )}
                    </div>
                    {!pregame && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 72, height: 66, fontSize: 64, fontWeight: 900 }}>{team.score ?? '–'}</div>}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '17px 12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #ffffff88', borderRadius: 8, backgroundColor: '#0b1220', padding: '6px 15px', fontSize: 23, fontWeight: 700, textTransform: 'uppercase', color: live ? (game.clock?.inIntermission ? '#fca5a5' : '#86efac') : '#fff' }}>
                  {live && !game.clock?.inIntermission && <div style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#4ade80' }} />}
                  {getShareGameStatus(game)}
                </div>
                {(venue || venueCity) && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, maxWidth: '100%', padding: '7px 15px', borderRadius: 10, backgroundColor: '#0b1220', textAlign: 'center' }}>
                    {venue && <span style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.15 }}>{venue}</span>}
                    {venueCity && <span style={{ fontSize: 17, color: '#dbe6f2', lineHeight: 1.15 }}>{venueCity}</span>}
                  </div>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#f8fafc', color: '#15191f', padding: '8px 12px' }}>
              {wordmark ? (
                <img src={`data:image/png;base64,${wordmark.toString('base64')}`} width={126} height={35} alt="Sploosh.AI" style={{ position: 'relative', top: -4 }} />
              ) : <span style={{ fontSize: 24, fontWeight: 800 }}>Sploosh.AI</span>}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 17, fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path d="M20 2 11 17c-1.5 2.6-2.6 3.4-5.3 3.4H2.5" fill="none" stroke="#985a2c" strokeWidth="3" strokeLinecap="round" />
                  <path d="M20 2 16.5 8" fill="none" stroke="#c83b39" strokeWidth="3" strokeLinecap="round" />
                  <ellipse cx="16.5" cy="21" rx="3.2" ry="1.8" fill="#0f172a" />
                </svg>
                {SITE.product}
              </div>
            </div>
          </div>
          {zamboni && (
            <div style={{ display: 'flex', width: 600, alignItems: 'center', justifyContent: 'center' }}>
              <img src={`data:image/png;base64,${zamboni.toString('base64')}`} width={380} height={238}
                alt="" style={{ objectFit: 'contain' }} />
            </div>
          )}
          {shots.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <svg width="600" height="267" viewBox="-15 -24 2430 1080">
                <path d={RINK_OUTLINE} fill="#fff" stroke="#666" strokeWidth={4} />
                {mascotSrc && <image href={mascotSrc} x={1000} y={310} width={400} height={358} />}
                {RinkMarkings({ opacity: SHOT_CHART_MARKINGS_OPACITY })}
                {shots.filter((shot) => !shot.goal).map((shot, index) => {
                  const { cx, cy } = transformCoordinates(shot.x, shot.y)
                  return <circle key={index} cx={cx} cy={cy} r={22} fill={palette[shot.side]} />
                })}
                {shots.filter((shot) => shot.goal).map((shot, index) => {
                  const { cx, cy } = transformCoordinates(shot.x, shot.y)
                  return <polygon key={index} points={getGoalStarPoints(cx, cy, 60)}
                    fill={palette[shot.side]} stroke="#fff" strokeWidth="10" />
                })}
              </svg>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24, fontSize: 23, color: eventLabel ? '#263449' : '#fff' }}>
                {(['away', 'home'] as const).map((side, index) => (
                  <div key={side} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 19, height: 19, borderRadius: 10, border: '2px solid #fff', backgroundColor: palette[side] }} />
                    {teams[index].abbrev}
                  </div>
                ))}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <polygon points={getGoalStarPoints(12, 12, 10)} fill={eventLabel ? "#263449" : "#fff"} />
                  </svg>
                  Goal
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': liveMock ? 'no-store' : 'public, max-age=60, s-maxage=60', ...(liveMock ? {} : { [TTL_HEADER]: lifetime(game.gameState) }) } },
  )
}
