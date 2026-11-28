'use client'
import Image from 'next/image'
import { parseISO } from 'date-fns'
import { format, formatInTimeZone } from 'date-fns-tz'
import { ExternalLink, Share2, Tv } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import { getGameCenterUrl, getGameShareUrl } from '@/lib/share-url'
import { specialGameBadge, specialEventTheme, needsGeneratedBanner } from '@/lib/utils/special-game'
import { SpecialEventBanner } from '@/components/shared/special-event-banner/special-event-banner'
import { formatVenueLine } from '@/lib/utils/venue-location'
import { SpecialGameBadge } from '@/components/shared/special-game-badge/special-game-badge'
import { QrCard, QrDivider } from './qr-code'
import { captureGameShared, captureLink } from '@/lib/analytics'
import { Scorebug } from './scorebug'
import { StickyScorebug } from './sticky-scorebug'

// Extended game data type that includes fields from both play-by-play and game center APIs
interface GameHeaderData {
  id?: number
  gameDate: string
  gameState: string
  startTimeUTC?: string
  awayTeam?: {
    abbrev: string
    logo?: string
    score?: number
    sog?: number
    record?: string
    rank?: string
  }
  homeTeam?: {
    abbrev: string
    logo?: string
    score?: number
    sog?: number
    record?: string
    rank?: string
  }
  clock?: {
    timeRemaining?: string
    inIntermission?: boolean
  }
  periodDescriptor?: {
    number: number
    periodType: string
  }
  period?: number
  venue?: {
    default?: string
  }
  venueLocation?: {
    default?: string
  }
  neutralSite?: boolean
  specialEvent?: {
    name: {
      default: string
    }
    lightLogoUrl: {
      default: string
    }
  }
  gameOutcome?: {
    lastPeriodType?: string
  }
  gameCenterLink?: string
  tvBroadcasts?: Array<{
    id: number
    market: string
    countryCode: string
    network: string
    sequenceNumber: number
    logo?: string
  }>
  gameVideo?: {
    threeMinRecap?: string
    condensedGame?: string
  }
}

interface GameHeaderProps {
  gameData: GameHeaderData
  className?: string
  lastRefreshTime?: Date | null
  /** Render the QR codes under the footer links; false when the page shows them elsewhere. */
  showQrCodes?: boolean
}

/**
 * GameHeader - Reusable game information header
 * Displays team logos, scores, records, SOG, game state, and venue
 * Matches the sidebar game card styling
 */
export const GameHeader: React.FC<GameHeaderProps> = ({ gameData, className = '', lastRefreshTime, showQrCodes = true }) => {
  const searchParams = useSearchParams()
  const scorebugRef = useRef<HTMLDivElement>(null)
  const [copyStatus, setCopyStatus] = useState<'copied' | 'failed' | null>(null)
  
  const timeZone = (() => {
    const tz = searchParams.get('tz');
    if (!tz) return Intl.DateTimeFormat().resolvedOptions().timeZone;
    try {
      Intl.DateTimeFormat(undefined, { timeZone: tz });
      return tz;
    } catch {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    }
  })();
  const awayTeamName = gameData.awayTeam?.abbrev || 'Away'
  const homeTeamName = gameData.homeTeam?.abbrev || 'Home'

  // Helper function to get the OT period display (OT, 2OT, 3OT, etc.)
  const getOTPeriodDisplay = (periodNumber: number) => {
    const otPeriodNum = periodNumber - 3
    return otPeriodNum > 1 ? `${otPeriodNum}OT` : 'OT'
  }

  const getOrdinalNum = (n: number) => {
    // Special case: 11, 12, 13 always end with "th"
    if (n % 100 >= 11 && n % 100 <= 13) {
      return n + 'th'
    }

    // All other numbers follow the simple pattern
    switch (n % 10) {
      case 1: return n + 'st'
      case 2: return n + 'nd'
      case 3: return n + 'rd'
      default: return n + 'th'
    }
  }

  const getGameStatus = () => {
    switch (gameData.gameState) {
      case 'CRIT':
      case 'LIVE':
        if (gameData.clock?.inIntermission) {
          if (gameData.periodDescriptor?.periodType === 'OT') {
            const otDisplay = getOTPeriodDisplay(gameData.periodDescriptor.number)
            return `${otDisplay} INT - ${gameData.clock?.timeRemaining}`
          } else if (gameData.periodDescriptor?.periodType === 'SO') {
            return `SO INT - ${gameData.clock?.timeRemaining}`
          } else {
            const ordinalPeriod = getOrdinalNum(gameData.periodDescriptor?.number || 1)
            return `${ordinalPeriod} INT - ${gameData.clock?.timeRemaining}`
          }
        }
        if (gameData.periodDescriptor) {
          if (gameData.periodDescriptor.periodType === 'OT') {
            const otDisplay = getOTPeriodDisplay(gameData.periodDescriptor.number)
            return `${otDisplay} - ${gameData.clock?.timeRemaining}`
          } else if (gameData.periodDescriptor.periodType === 'SO') {
            return `SO - ${gameData.clock?.timeRemaining}`
          } else {
            return `${getOrdinalNum(gameData.periodDescriptor.number)} Period - ${gameData.clock?.timeRemaining}`
          }
        }
        return `Period ${gameData.period} - ${gameData.clock?.timeRemaining}`
      case 'FUT':
      case 'PRE':
        if (gameData.startTimeUTC) {
          return formatInTimeZone(
            parseISO(gameData.startTimeUTC),
            timeZone,
            'h:mm a zzz'
          )
        }
        return 'Scheduled'
      case 'FINAL':
      case 'OFF':
        if (gameData.periodDescriptor?.periodType === 'OT') {
          const otDisplay = getOTPeriodDisplay(gameData.periodDescriptor.number)
          return `Final (${otDisplay})`
        } else if (gameData.periodDescriptor?.periodType === 'SO') {
          return 'Final (SO)'
        }
        return 'Final'
      default:
        return gameData.gameState
    }
  }

  const getGameStateClass = () => {
    if (gameData.gameState === 'LIVE' || gameData.gameState === 'CRIT') {
      if (gameData.clock?.inIntermission) {
        return 'text-red-500'
      }
      return 'text-green-500'
    }
    return 'text-muted-foreground'
  }

  const formatGameDate = () => {
    // Use parseISO and format in UTC to avoid timezone conversion issues
    // gameDate is in YYYY-MM-DD format and should be displayed as-is
    if (!gameData.gameDate) return ''
    const date = parseISO(gameData.gameDate)
    const day = formatInTimeZone(date, 'UTC', 'd')
    const ordinalSuffix = getOrdinalNum(parseInt(day))
    const formattedDate = formatInTimeZone(date, 'UTC', 'EEEE, MMMM')
    return `${formattedDate} ${ordinalSuffix}, ${formatInTimeZone(date, 'UTC', 'yyyy')}`
  }

  const gameCenterUrl = gameData.gameCenterLink ? getGameCenterUrl(gameData.gameCenterLink) : null
  const shareUrl = gameData.id !== undefined ? getGameShareUrl(gameData.id) : null

  const reportShare = (method: 'share_sheet' | 'copied') => {
    const { id, gameDate, awayTeam, homeTeam } = gameData
    if (id !== undefined && awayTeam && homeTeam) captureGameShared({ id, gameDate, awayTeam, homeTeam }, method)
  }

  const handleShareClick = async () => {
    if (!shareUrl) return
    const title = `${awayTeamName} vs ${homeTeamName}`
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url: shareUrl })
        reportShare('share_sheet')
      } catch (err) {
        // The user closing the share sheet is not an error
        if (!(err instanceof DOMException && err.name === 'AbortError')) {
          console.error('Share failed:', err)
        }
      }
      return
    }
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopyStatus('copied')
      reportShare('copied')
    } catch {
      setCopyStatus('failed')
    }
  }

  useEffect(() => {
    if (!copyStatus) return
    const timer = setTimeout(() => setCopyStatus(null), 2000)
    return () => clearTimeout(timer)
  }, [copyStatus])

  const handleGameCenterClick = () => {
    if (gameData.gameCenterLink) {
      const baseUrl = 'https://www.nhl.com'
      captureLink(`${baseUrl}${gameData.gameCenterLink}`, false)
      window.open(`${baseUrl}${gameData.gameCenterLink}`, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {/* Special Event Banner */}
      {gameData.specialEvent?.lightLogoUrl?.default && (
        <div className="relative w-full h-16 bg-white rounded-md overflow-hidden">
          <Image
            src={gameData.specialEvent.lightLogoUrl.default}
            alt={gameData.specialEvent.name?.default || 'Special Event'}
            fill
            className="object-contain"
          />
        </div>
      )}

      {needsGeneratedBanner(gameData) && (
        <SpecialEventBanner name={gameData.specialEvent!.name.default} theme={specialEventTheme(gameData)} className="rounded-md" />
      )}

      {/* Scorebug: logos, scores, status, and arena line */}
      <div ref={scorebugRef}>
        <Scorebug
          variant="split"
          awayTeam={gameData.awayTeam}
          homeTeam={gameData.homeTeam}
          status={getGameStatus()}
          statusClass={getGameStateClass()}
          showSog={['LIVE', 'CRIT', 'FINAL', 'OFF'].includes(gameData.gameState)}
          venue={formatVenueLine(gameData.venue, gameData.venueLocation) || 'Unknown Venue'}
        />
      </div>

      {/* Compact scorebug pinned to the top once the one above scrolls away */}
      <StickyScorebug
        targetRef={scorebugRef}
        away={gameData.awayTeam}
        home={gameData.homeTeam}
        status={getGameStatus()}
        showSog={['LIVE', 'CRIT', 'FINAL', 'OFF'].includes(gameData.gameState)}
      />

      {/* Special Event Name */}
      {specialGameBadge(gameData) && !needsGeneratedBanner(gameData) && (
        <div className="flex justify-center">
          <SpecialGameBadge label={specialGameBadge(gameData)} theme={gameData.specialEvent ? specialEventTheme(gameData) : undefined} />
        </div>
      )}

      {/* Game Date and Venue */}
      <div className="text-center space-y-0.5">
        <div className="text-xs sm:text-sm text-muted-foreground">
          {formatGameDate()}
        </div>
        {lastRefreshTime && (
          <div className="text-xs text-muted-foreground mt-1">
            Last updated @ {format(lastRefreshTime, 'h:mm:ss a zzz', { timeZone })}
          </div>
        )}
      </div>

      {/* Broadcast Information */}
      {gameData.tvBroadcasts && gameData.tvBroadcasts.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 pt-2 border-t border-border/30 text-xs">
          <div className="flex items-center gap-1.5 whitespace-nowrap font-medium text-muted-foreground">
            <Tv className="h-3.5 w-3.5" />
            <span>Watch On</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {gameData.tvBroadcasts.map((broadcast, index) => (
              <span key={broadcast.id} className="text-foreground">
                {broadcast.network}
                {index < gameData.tvBroadcasts!.length - 1 && <span className="text-muted-foreground mx-1">•</span>}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* NHL Game Center and Share links, each with a QR code */}
      {(gameCenterUrl || shareUrl) && (
        <div className={`flex justify-center pt-1 ${showQrCodes ? 'flex-col items-center gap-5 sm:flex-row sm:items-start sm:gap-14 md:gap-20 lg:gap-28' : 'flex-wrap items-start gap-6'}`}>
          {gameCenterUrl && (
            <div className="flex flex-col items-center gap-3">
              <div className="relative flex justify-center">
                <button
                  onClick={handleGameCenterClick}
                  className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 transition-colors"
                >
                  <span>NHL® Game Center</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
              </div>
              {showQrCodes && (
                <QrCard url={gameCenterUrl} variant="nhl" label="QR code for NHL Game Center" testId="qr-game-center" />
              )}
            </div>
          )}
          {showQrCodes && gameCenterUrl && shareUrl && <QrDivider />}
          {shareUrl && (
            <div className="flex flex-col items-center gap-3">
              <div className="relative flex justify-center">
                <button
                  onClick={handleShareClick}
                  className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 transition-colors"
                >
                  <span>Share</span>
                  <Share2 className="h-3 w-3" />
                </button>
                <span
                  role="status"
                  aria-live="polite"
                  className="absolute left-full top-0 ml-2 whitespace-nowrap text-xs text-muted-foreground"
                >
                  {copyStatus === 'copied' ? 'Link copied' : copyStatus === 'failed' ? "Couldn't copy link" : ''}
                </span>
              </div>
              {showQrCodes && (
                <QrCard url={shareUrl} variant="sploosh" label="QR code for Sploosh.AI Hockey Analytics" testId="qr-share" />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
