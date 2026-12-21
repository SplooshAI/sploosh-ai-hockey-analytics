'use client'
import { UpdatesSignup } from '@/components/shared/updates/updates-signup'
import { PuckDrop } from '@/components/features/game-header/puck-drop'
import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { MainLayout } from '@/components/layouts/main-layout'
import { NHLEdgeHockeyRink } from '@/components/features/hockey-rink/nhl-edge-hockey-rink/nhl-edge-hockey-rink'
import { GameHeader, GameQrCodes, QrCard } from '@/components/features/game-header'
import { ShotChart } from '@/components/features/shot-chart/shot-chart'
import { GoaliesInNet } from '@/components/features/goalies/goalies-in-net'
import { GameTimeline } from '@/components/features/game-timeline/game-timeline'
import { ErrorMessage } from '@/components/shared/error'
import { hasLocationData } from '@/lib/utils/shot-chart-utils'
import { isFinalGameState } from '@/lib/utils/formatters'
import { getFriendlyErrorMessage, getFriendlyErrorTitle } from '@/lib/utils/error-messages'
import { standingsByTeam, formatRank, previousDate, type TeamStanding } from '@/lib/utils/standings'
import { getAppShareUrl } from '@/lib/share-url'
import { PromoTourButton } from '@/components/shared/promo/promo-tour-button'
import { VIEW_PARAMS } from '@/lib/view-link'
import { syncPagePreview } from '@/lib/page-preview'
import { Cache } from '@/lib/utils/cache'
import { cacheImage, getImageUrl } from '@/lib/utils/image-cache'
import { Check, Copy, Download } from 'lucide-react'
import type { NHLEdgePlayByPlay } from '../lib/api/nhl-edge/types/nhl-edge'
import { useSectionView } from '@/components/shared/analytics'
import { captureGameViewed, captureNhlRateLimited, type GameVia, type ViewedGame } from '@/lib/analytics'

type HeaderTeamInfo = { awayRecord?: string; homeRecord?: string; standings: Record<string, TeamStanding> }

function withTeamInfo<T extends { abbrev: string; record?: string }>(team: T, info: HeaderTeamInfo | null, side: 'away' | 'home') {
  if (!info) return team
  // Record going into the game: from the previous day's standings, else the scores feed
  const record = info.standings[team.abbrev]?.record || team.record || (side === 'away' ? info.awayRecord : info.homeRecord)
  return { ...team, ...(record ? { record } : {}), rank: formatRank(info.standings[team.abbrev]) }
}

const RATE_LIMIT_RETRY_DELAY_MS = 30_000

type RateLimitCooldown = { gameId: number; until: number }

function createRateLimitCooldown(gameId: number, delay: number): RateLimitCooldown {
  return { gameId, until: Date.now() + delay }
}

function isCoolingDown(cooldown: RateLimitCooldown | null, gameId: number) {
  return cooldown?.gameId === gameId && Date.now() < cooldown.until
}

function rateLimitRetryDelay(retryAfter: string | null) {
  if (!retryAfter) return RATE_LIMIT_RETRY_DELAY_MS
  const delay = /^\d+$/.test(retryAfter) ? Number(retryAfter) * 1000 : Date.parse(retryAfter) - Date.now()
  return Number.isFinite(delay) ? Math.max(RATE_LIMIT_RETRY_DELAY_MS, delay) : RATE_LIMIT_RETRY_DELAY_MS
}

function HomeContent() {
  const searchParams = useSearchParams()
  const [playByPlayData, setPlayByPlayData] = useState<NHLEdgePlayByPlay | null>(null)
  const [gameCenterData, setGameCenterData] = useState<any | null>(null)
  // The play-by-play has the special event name but not the neutralSite flag; the scores feed does.
  const [neutralSite, setNeutralSite] = useState<{ gameId: number; value: boolean } | null>(null)
  // Records come from the scores feed (the same source as the sidebar cards); ranks from the standings feed.
  const [headerTeamInfo, setHeaderTeamInfo] = useState<{ gameId: number; awayRecord?: string; homeRecord?: string; standings: Record<string, TeamStanding> } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null)
  const [lastRefreshTime, setLastRefreshTime] = useState<Date | null>(null)
  const [rateLimit, setRateLimit] = useState<{ gameId: number; retryScheduled: boolean } | null>(null)
  const [isUsingCachedData, setIsUsingCachedData] = useState(false)
  const [cachedLogoUrl, setCachedLogoUrl] = useState<string>('/sploosh.ai/sploosh-ai-character-transparent.png')
  const isSelectingGameRef = useRef(false)
  // How the current game was opened, and the game already reported, so refreshes are not counted
  const gameViaRef = useRef<GameVia>('link')
  const reportedGameRef = useRef<number | null>(null)
  const selectedGameIdRef = useRef<number | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  // A successful refresh remains the newest snapshot even when browser storage is full.
  const latestGameRef = useRef<{ playByPlayData: NHLEdgePlayByPlay; gameCenterData: unknown } | null>(null)
  // The game whose records and standings are in hand: they do not change while it is played
  const teamInfoFor = useRef<number | null>(null)

  const rateLimitCooldown = useRef<RateLimitCooldown | null>(null)
  const rateLimitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const isRateLimited = rateLimit !== null && rateLimit.gameId === selectedGameId

  useEffect(() => () => clearTimeout(rateLimitTimer.current), [])

  // Cache the Sploosh.AI logo on mount
  useEffect(() => {
    const logoUrl = '/sploosh.ai/sploosh-ai-character-transparent.png'
    const cacheKey = 'sploosh-logo'

    // Get cached version or original URL
    const url = getImageUrl(logoUrl, cacheKey)
    setCachedLogoUrl(url)

    // If not cached yet, cache it in the background
    if (url === logoUrl && navigator.onLine) {
      cacheImage(logoUrl, cacheKey).then(cached => {
        if (cached) {
          setCachedLogoUrl(cached)
        }
      }).catch(console.error)
    }
  }, [])

  const fetchGameData = async (gameId: number, automaticRetry = false) => {
    if (!automaticRetry && isCoolingDown(rateLimitCooldown.current, gameId)) return
    clearTimeout(rateLimitTimer.current)
    let throttledRequest: { endpoint: 'play_by_play' | 'game_center'; delay: number } | undefined

    // Cancel any in-flight requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // Create new abort controller for this request
    const abortController = new AbortController()
    abortControllerRef.current = abortController

    try {
      // Fetch both play-by-play and game center data in parallel
      const [playByPlayResponse, gameCenterResponse] = await Promise.all([
        fetch(`/api/nhl/play-by-play?gameId=${gameId}`, { signal: abortController.signal }),
        fetch(`/api/nhl/game-center?gameId=${gameId}`, { signal: abortController.signal })
      ])

      if (!playByPlayResponse.ok || !gameCenterResponse.ok) {
        const failedResponse = !playByPlayResponse.ok ? playByPlayResponse : gameCenterResponse
        const throttledResponse = playByPlayResponse.status === 429 ? playByPlayResponse : gameCenterResponse
        if (throttledResponse.status === 429) {
          throttledRequest = {
            endpoint: throttledResponse === playByPlayResponse ? 'play_by_play' : 'game_center',
            delay: rateLimitRetryDelay(throttledResponse.headers.get('Retry-After')),
          }
        }
        throw new Error(`NHL game data request returned HTTP ${failedResponse.status}`)
      }

      const [playByPlayData, gameCenterData] = await Promise.all([
        playByPlayResponse.json(),
        gameCenterResponse.json()
      ])

      // Only update state if this is still the selected game (use ref for current value)
      if (selectedGameIdRef.current === gameId && !abortController.signal.aborted) {
        latestGameRef.current = { playByPlayData, gameCenterData }
        setPlayByPlayData(playByPlayData)
        setGameCenterData(gameCenterData)
        setLastRefreshTime(new Date())
        setError(null)
        setIsUsingCachedData(false)
        setRateLimit(null)
        rateLimitCooldown.current = null

        // Cache the successful response
        Cache.set(`game_${gameId}`, { playByPlayData, gameCenterData })

        // Best effort: learn from the scores feed whether this is a neutral-site game. A failure only
        // means no neutral-site badge; it never blocks the game.
        if (playByPlayData?.gameDate && teamInfoFor.current !== gameId) {
          fetch(`/api/nhl/scores?date=${playByPlayData.gameDate}`, { signal: abortController.signal })
            .then((response) => response.json())
            .then(async (scores) => {
              const scoreGame = scores?.games?.find((g: { id: number }) => g.id === gameId)
              const flagged = Boolean(scoreGame?.neutralSite)
              setNeutralSite({ gameId, value: flagged })
              setHeaderTeamInfo((prev) => ({ gameId, awayRecord: scoreGame?.awayTeam?.record, homeRecord: scoreGame?.homeTeam?.record, standings: prev?.gameId === gameId ? prev.standings : {} }))
              // Standings from the day before show where teams stood going into the game. Optional: if the feed
              // fails, the header keeps the scores-feed record and no rank.
              const standings = await fetch(`/api/nhl/standings?date=${previousDate(playByPlayData.gameDate)}`, { signal: abortController.signal })
                .then((response) => (response.ok ? response.json() : null))
                .catch(() => null)
              setHeaderTeamInfo({ gameId, awayRecord: scoreGame?.awayTeam?.record, homeRecord: scoreGame?.homeTeam?.record, standings: standingsByTeam(standings) })
              // Only once both answered, so a failure is tried again on the next refresh
              if (scoreGame && standings) teamInfoFor.current = gameId
            })
            .catch(() => {})
        }
      }
    } catch (err) {
      // Ignore abort errors - they're expected when switching games
      if (abortController.signal.aborted || (err instanceof Error && err.name === 'AbortError')) {
        return
      }

      if (selectedGameIdRef.current === gameId) {
        // Prefer the most recent successful response in this session over a disk snapshot.
        const latest = latestGameRef.current
        const fallback = latest?.playByPlayData.id === gameId
          ? latest
          : Cache.getStale<{ playByPlayData: NHLEdgePlayByPlay; gameCenterData: typeof gameCenterData }>(`game_${gameId}`)?.data

        if (fallback?.playByPlayData?.gameState && fallback.playByPlayData.awayTeam && fallback.playByPlayData.homeTeam) {
          setPlayByPlayData(fallback.playByPlayData)
          setGameCenterData(fallback.gameCenterData)
          setIsUsingCachedData(true)
          setError(null) // Clear error since we have cached data to show
        } else if (!throttledRequest) {
          setError(getFriendlyErrorMessage(err))
        }

        if (throttledRequest) {
          const { endpoint, delay } = throttledRequest
          captureNhlRateLimited(endpoint, automaticRetry)
          rateLimitCooldown.current = createRateLimitCooldown(gameId, delay)
          setRateLimit({ gameId, retryScheduled: !automaticRetry })
          if (!automaticRetry) {
            rateLimitTimer.current = setTimeout(() => {
              if (selectedGameIdRef.current === gameId) void fetchGameData(gameId, true)
            }, delay)
          }
          return
        }

        setRateLimit(null)
        console.warn('Error fetching game data:', err)
      }
    }
  }

  const handleGameSelect = async (gameId: number) => {
    if (isCoolingDown(rateLimitCooldown.current, gameId)) return
    // Prevent sidebar refresh from interfering with game selection
    isSelectingGameRef.current = true
    gameViaRef.current = 'sidebar'

    // Immediately clear old data and set loading
    setError(null)
    setPlayByPlayData(null)
    setGameCenterData(null)
    setLoading(true)
    selectedGameIdRef.current = gameId
    setSelectedGameId(gameId)

    // Update URL with gameId query parameter (use replace to avoid navigation issues offline)
    try {
      const url = new URL(window.location.href)
      url.searchParams.set('gameId', gameId.toString())
      // A shared play belongs to the game it was shared from
      for (const param of ['event', 'replay', ...VIEW_PARAMS]) url.searchParams.delete(param)
      window.history.replaceState({}, '', url)
    } catch (err) {
      console.error('Failed to update URL:', err)
    }

    // Fetch game data directly
    await fetchGameData(gameId).finally(() => setLoading(false))

    // Allow sidebar refresh again after game selection is complete
    setTimeout(() => {
      isSelectingGameRef.current = false
    }, 100)
  }

  // After the address has moved to another game, or back to the plain view
  useEffect(() => syncPagePreview(), [selectedGameId])

  useEffect(() => {
    if (selectedGameId === null) {
      reportedGameRef.current = null
      return
    }
    if (playByPlayData?.id !== selectedGameId || !playByPlayData.awayTeam || !playByPlayData.homeTeam) return
    if (reportedGameRef.current === selectedGameId) return
    reportedGameRef.current = selectedGameId
    // The feed sends one periodDescriptor object and a clock, which NHLEdgePlayByPlay does not describe
    captureGameViewed(playByPlayData as unknown as ViewedGame, gameViaRef.current)
  }, [playByPlayData, selectedGameId])

  const headerRef = useSectionView<HTMLDivElement>('header', playByPlayData?.id === selectedGameId ? playByPlayData : null)

  // Load game from URL on mount or when URL changes
  useEffect(() => {
    const gameIdParam = searchParams.get('gameId')
    if (gameIdParam) {
      const gameId = parseInt(gameIdParam, 10)
      // Allow reloading the same game by checking if it's a valid gameId
      // This fixes the bug where clicking the current game in URL wouldn't reload
      if (!isNaN(gameId) && gameId !== selectedGameId) {
        if (!isSelectingGameRef.current) gameViaRef.current = 'link'
        setLoading(true)
        setError(null)
        selectedGameIdRef.current = gameId
        setSelectedGameId(gameId)
        fetchGameData(gameId).finally(() => setLoading(false))
      }
    } else {
      // No gameId in URL - clear the selected game and show default view
      if (selectedGameId !== null) {
        selectedGameIdRef.current = null
        abortControllerRef.current?.abort()
        clearTimeout(rateLimitTimer.current)
        setSelectedGameId(null)
        setRateLimit(null)
        setPlayByPlayData(null)
        setGameCenterData(null)
        setError(null)
        setLastRefreshTime(null)
      }
    }
  }, [searchParams, selectedGameId])

  // Handle sidebar refresh - refresh selected game data
  const handleSidebarRefresh = () => {
    // Don't refresh if a game selection is in progress to avoid race condition
    if (isSelectingGameRef.current) {
      return
    }

    if (selectedGameId && playByPlayData) {
      // Only refresh non-final games
      const isFinalGame = isFinalGameState(playByPlayData.gameState)
      if (!isFinalGame) {
        fetchGameData(selectedGameId)
      }
    }
  }

  const handleCopyJson = () => {
    if (playByPlayData) {
      navigator.clipboard.writeText(JSON.stringify(playByPlayData, null, 2))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleDownloadJson = () => {
    if (playByPlayData) {
      const gameDate = playByPlayData.gameDate.split('T')[0].replace(/-/g, '')
      const filename = `${gameDate}-${playByPlayData.awayTeam.abbrev}-vs-${playByPlayData.homeTeam.abbrev}-${playByPlayData.id}.json`
      const json = JSON.stringify(playByPlayData, null, 2)
      const blob = new Blob([json], { type: 'application/json' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    }
  }

  return (
    <MainLayout onGameSelect={handleGameSelect} onSidebarRefresh={handleSidebarRefresh} footerSignup={false}>
      {/* Show playful rink only when no game is selected */}
      {!playByPlayData && !loading && !error && !isRateLimited && (
        <div className="text-center text-muted-foreground pt-16">
          <div className="flex justify-center pb-6">
            <UpdatesSignup place="home" />
          </div>
          <div className="flex justify-center items-center w-full h-full">
            <NHLEdgeHockeyRink
              className="w-full h-auto"
              displayZamboni={true}
              iceTexturePattern="none"
            />
          </div>
          <div className="flex justify-center pt-6">
            <PromoTourButton />
          </div>
          <div className="flex justify-center pt-6">
            <QrCard
              url={getAppShareUrl()}
              variant="sploosh"
              label="QR code for Sploosh.AI Hockey Analytics"
              testId="qr-app-share"
              hint="Scan or tap to share the app"
              linkLabel="Open Sploosh.AI Hockey Analytics"
            />
          </div>
        </div>
      )}

      {loading && (
        <div className="text-center text-muted-foreground">
          Loading play-by-play data...
        </div>
      )}

      {error && (
        <div className="relative">
          {/* Background ice rink with zambonis */}
          <div className="absolute inset-0 flex justify-center items-center opacity-10 pointer-events-none">
            <NHLEdgeHockeyRink
              className="w-full max-w-4xl h-auto"
              displayZamboni={true}
              iceTexturePattern="none"
            />
          </div>
          {/* Error message overlay */}
          <div className="relative z-10 flex items-center justify-center min-h-[500px]">
            <div className="max-w-2xl mx-auto">
              <ErrorMessage
                title={getFriendlyErrorTitle(error)}
                message={error}
                onRetry={selectedGameId ? () => {
                  setLoading(true)
                  setError(null)
                  fetchGameData(selectedGameId).finally(() => setLoading(false))
                } : undefined}
                retryLabel="Try Again"
              />
            </div>
          </div>
        </div>
      )}

      {isRateLimited && (
        <div role="status" className="mb-6 rounded-lg border border-amber-500/30 bg-amber-500/10 py-4 pl-14 pr-4">
          <p className="font-semibold">The NHL is temporarily limiting requests</p>
          <p className="mt-1 text-sm">
            {playByPlayData && 'Showing the last available score. '}
            {rateLimit?.retryScheduled ? 'We’ll retry automatically. You can leave this page open.' : 'The NHL is still limiting requests. Please wait before refreshing.'}
          </p>
        </div>
      )}

      {playByPlayData && (
        <div className="space-y-6">
          {/* Cached data indicator */}
          {isUsingCachedData && !isRateLimited && (
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <svg className="h-5 w-5 shrink-0 mt-0.5 text-yellow-600 dark:text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-yellow-600 dark:text-yellow-400">Offline Mode</h3>
                  <p className="text-sm text-yellow-600/90 dark:text-yellow-400/90 mt-1">
                    Unable to connect to NHL servers. Showing cached data from your last visit.
                    <button
                      onClick={() => {
                        setLoading(true)
                        setError(null)
                        setIsUsingCachedData(false)
                        if (selectedGameId) {
                          fetchGameData(selectedGameId).finally(() => setLoading(false))
                        }
                      }}
                      className="ml-2 underline hover:no-underline font-medium"
                    >
                      Try again
                    </button>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Game Header */}
          <div ref={headerRef} className="bg-card rounded-lg p-6 shadow-xs">
            { }
            <GameHeader
              gameData={{
                ...playByPlayData,
                awayTeam: withTeamInfo(playByPlayData.awayTeam, headerTeamInfo?.gameId === playByPlayData.id ? headerTeamInfo : null, 'away'),
                homeTeam: withTeamInfo(playByPlayData.homeTeam, headerTeamInfo?.gameId === playByPlayData.id ? headerTeamInfo : null, 'home'),
                gameCenterLink: `/gamecenter/${playByPlayData.id}/recap`,
                neutralSite: neutralSite !== null && neutralSite.gameId === playByPlayData.id && neutralSite.value,
                tvBroadcasts: gameCenterData?.tvBroadcasts || [],
                gameVideo: gameCenterData?.gameVideo
              } as any}
              lastRefreshTime={lastRefreshTime}
              showQrCodes={!hasLocationData(playByPlayData)}
              beforeLinks={!hasLocationData(playByPlayData) && (playByPlayData.gameState === 'FUT' || playByPlayData.gameState === 'PRE')
                ? <PuckDrop startTimeUTC={(playByPlayData as { startTimeUTC?: string }).startTimeUTC} />
                : undefined}
            />
          </div>

          {/* Who started in net, and who replaced them */}
          <GoaliesInNet gameData={playByPlayData} gameCenterData={gameCenterData} className="bg-card rounded-lg p-6 shadow-xs empty:hidden" />

          <div className="flex justify-center">
            <UpdatesSignup place="header" />
          </div>

          {/* Visualization - Shot Chart or Timeline based on data availability */}
          {hasLocationData(playByPlayData) ? (
            <>
              {/* Shot Chart */}
              <div className="bg-card rounded-lg p-6 shadow-xs">
                <ShotChart
                  gameData={{...playByPlayData, ...gameCenterData}}
                  showCenterLogo={true}
                  centerIceLogo={cachedLogoUrl}
                  belowChart={<UpdatesSignup place="under_chart" className="mt-2" />}
                />
                <UpdatesSignup place="under_stats" className="mt-6" />
                <GameQrCodes
                  gameId={playByPlayData.id}
                  gameCenterLink={`/gamecenter/${playByPlayData.id}/recap`}
                  className="mt-6 pt-6 border-t border-border/30"
                />
              </div>

              {/* Timeline */}
              <div className="bg-card rounded-lg p-6 shadow-xs">
                <GameTimeline gameData={playByPlayData} />
              </div>
            </>
          ) : playByPlayData.gameState === 'FUT' || playByPlayData.gameState === 'PRE' ? null : (
            <div className="bg-card rounded-lg p-6 shadow-xs">
              {(playByPlayData.gameState === 'LIVE' || playByPlayData.gameState === 'CRIT') ? (
                /* Live Games with no shots yet - Show Timeline */
                <div className="space-y-4">
                  <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                    <p className="text-sm text-green-600 dark:text-green-400">
                      <strong>Game in Progress:</strong> No shots recorded yet. The shot chart will appear once shots are taken.
                    </p>
                  </div>
                  <GameTimeline gameData={playByPlayData} />
                </div>
              ) : (
                /* Historical Games - Show Timeline */
                <div className="space-y-4">
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                    <p className="text-sm text-blue-600 dark:text-blue-400">
                      <strong>Historical Game:</strong> This game was played before shot location tracking was implemented (pre-2007).
                      Showing timeline view with goals and penalties instead.
                    </p>
                  </div>
                  <GameTimeline gameData={playByPlayData} />
                </div>
              )}
            </div>
          )}

          {/* Raw JSON Data (Collapsible) */}
          <details className="bg-card rounded-lg p-6 shadow-xs">
            <summary className="cursor-pointer font-semibold text-lg mb-4">
              Raw Game Data (JSON)
            </summary>
            <div className="overflow-auto relative">
              <div className="absolute top-2 right-2 flex gap-2">
                <button
                  onClick={handleDownloadJson}
                  className="p-2 rounded-md hover:bg-background/10 transition-colors"
                  title="Download JSON"
                >
                  <Download className="h-4 w-4" />
                </button>
                <button
                  onClick={handleCopyJson}
                  className="p-2 rounded-md hover:bg-background/10 transition-colors"
                  title="Copy JSON"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
              <pre className="text-xs p-4 bg-muted rounded-lg">
                {JSON.stringify(playByPlayData, null, 2)}
              </pre>
            </div>
          </details>
        </div>
      )}
    </MainLayout>
  )
}

export default function Home() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading...</div>}>
      <HomeContent />
    </Suspense>
  )
}
