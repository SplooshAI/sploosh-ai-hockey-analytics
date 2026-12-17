/**
 * ShotChart - Complete shot chart visualization combining NHL rink and shot overlay
 * 
 * Displays all shots from a game on an NHL rink, with filtering options for:
 * - Team selection
 * - Period selection
 * - Shot type (goals, shots on goal, missed/blocked)
 * 
 * @example
 * <ShotChart gameData={playByPlayData} />
 */

'use client'

import * as React from 'react'
import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { NHLEdgeHockeyRink } from '@/components/features/hockey-rink/nhl-edge-hockey-rink/nhl-edge-hockey-rink'
import { SHOT_CHART_MARKINGS_OPACITY } from '@/components/features/hockey-rink/nhl-edge-hockey-rink/rink-markings'

export { SHOT_CHART_MARKINGS_OPACITY } from '@/components/features/hockey-rink/nhl-edge-hockey-rink/rink-markings'
import { ShotTooltip } from './shot-tooltip'
import { HOVER_CLOSE_DELAY_MS, HOVER_OPEN_DELAY_MS, HOVER_SWITCH_DELAY_MS, type Point } from '@/lib/utils/tooltip-placement'
import { VideoOverlay } from './video-overlay'
import { scorebugColors } from '@/components/features/game-header/scorebug'
import { goalStarPolygons } from '@/lib/utils/goal-star'
import { getShareGameStatus } from '@/lib/game-share-card'
import { buildShotChartSvg, exportFileName, type ExportOptions } from '@/lib/shot-chart-export'
import { captureFilterChanged, capturePlayEvent, captureViewLinkOpened, captureShotChartExported, captureShotChartPreviewed, type FilterChange, type PlayRef } from '@/lib/analytics'
import { useSectionView } from '@/components/shared/analytics'
import { ShareViewButton } from '@/components/shared/share-play/share-view-button'
import { readViewLink, SHOT_RESULTS, type ShotResult } from '@/lib/view-link'
import { SharePlayButton } from '@/components/shared/share-play/share-play-button'
import { ShotChartExportDialog } from './shot-chart-export-dialog'
import { ShotStatistics, teamShotStats } from './shot-statistics'
import { ShotChartOverlay } from './shot-chart-overlay'
import {
  parseShotsFromEdge,
  filterShotsByTeam,
  filterShotsByPeriod,
  filterShotsByResult,
  getPlayerName,
  transformCoordinates,
  type ShotEvent,
} from '@/lib/utils/shot-chart-utils'
import { formatTeamFullName, formatPeriodLabel, isFinalGameState } from '@/lib/utils/formatters'

interface ShotChartProps {
  /** Complete NHL EDGE game data */
   
  gameData: any
  /** Optional className for the container */
  className?: string
  /** Shown under the chart's Share and Export buttons, above the statistics */
  belowChart?: React.ReactNode
  /** Whether to show the center ice logo */
  showCenterLogo?: boolean
  /** Center ice logo URL (defaults to NHL logo) */
  centerIceLogo?: string
}

interface ShotChartStats {
  totalShots: number
  goals: number
  shotsOnGoal: number
  missedShots: number
  blockedShots: number
}

/**
 * Calculate shot statistics
 */
function calculateStats(shots: ShotEvent[]): ShotChartStats {
  return {
    totalShots: shots.length,
    goals: shots.filter(s => s.result === 'goal').length,
    shotsOnGoal: shots.filter(s => s.result === 'shot-on-goal').length,
    missedShots: shots.filter(s => s.result === 'missed-shot').length,
    blockedShots: shots.filter(s => s.result === 'blocked-shot').length,
  }
}



export const ShotChart: React.FC<ShotChartProps> = ({
  belowChart,
  gameData,
  className = '',
  showCenterLogo = false,
  centerIceLogo,
}) => {
  // Parse all shots from game data
  const allShots = useMemo(() => parseShotsFromEdge(gameData), [gameData])
  
  // Load preferences from localStorage
  const loadPreferences = () => {
    if (typeof window === 'undefined') return null
    try {
      const saved = localStorage.getItem('shotChartPreferences')
      return saved ? JSON.parse(saved) : null
    } catch (error) {
      console.error('Failed to load shot chart preferences:', error)
      return null
    }
  }

  const savedPrefs = loadPreferences()
  
  // A shared view's filters win over the saved ones, and are not saved over them
  const [linkedView] = useState(() => (typeof window === 'undefined' ? null : readViewLink(window.location.search, gameData.id, 'shot_chart')))
  const fromLinkRef = React.useRef(Boolean(linkedView))

  // Filter state with localStorage defaults
  const [selectedTeam, setSelectedTeam] = useState<number | undefined>(
    () => [gameData.awayTeam, gameData.homeTeam].find((t) => t?.abbrev === linkedView?.team)?.id,
  )
  const [selectedPeriod, setSelectedPeriod] = useState<number | undefined>(linkedView?.period)
  const [selectedResults, setSelectedResults] = useState<Array<'goal' | 'shot-on-goal' | 'missed-shot' | 'blocked-shot'>>(
    (linkedView ? SHOT_RESULTS.filter((r) => linkedView.show.includes(r)) as ShotResult[] : undefined) ?? savedPrefs?.selectedResults ?? [
      'goal',
      'shot-on-goal',
      'missed-shot',
      'blocked-shot',
    ]
  )
  const [markerScale, setMarkerScale] = useState(savedPrefs?.markerScale ?? 1.5)

  // Tooltip state
  const [hoveredShot, setHoveredShot] = useState<{
    shot: ShotEvent
    x: number
    y: number
    playerName: string
    teamLogo?: string
    teamName?: string
    teamAbbrev?: string
    teamColor?: string
    playerHeadshot?: string
    assistNames?: string[]
    goalieInNetName?: string
    /** Where the other markers are on screen, so the popup can stay off them */
    nearby?: Point[]
  } | null>(null)
  const [isTooltipHovered, setIsTooltipHovered] = useState(false)
  const hideTimeoutRef = React.useRef<NodeJS.Timeout | null>(null)
  // A popup opens once the pointer has rested on a marker, so sweeping across the chart opens none
  const showTimeoutRef = React.useRef<NodeJS.Timeout | null>(null)
  const chartSvgRef = React.useRef<SVGSVGElement>(null)
  // The markers drawn now, kept where the handlers above the filters can reach them
  const drawnShotsRef = React.useRef<ShotEvent[]>([])
  const openShotIdRef = React.useRef<number | null>(null)
  const pendingShotIdRef = React.useRef<number | null>(null)
  useEffect(() => () => {
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
    if (showTimeoutRef.current) clearTimeout(showTimeoutRef.current)
  }, [])
  
  // Video overlay state
  const [videoOverlay, setVideoOverlay] = useState<{
    url: string
    playerName: string
    teamAbbrev?: string
    play: PlayRef
  } | null>(null)

  // A detail counts once it has stayed open, so sweeping the pointer across markers is not counted
  const reportedShotsRef = React.useRef(new Set<string>())
  const playRef = (shot: ShotEvent): PlayRef => ({
    surface: 'shot_chart',
    game: gameData,
    eventType: shot.result,
    period: shot.period,
    eventId: shot.eventId,
  })
  const openShot = hoveredShot?.shot
  useEffect(() => {
    openShotIdRef.current = openShot?.eventId ?? null
  }, [openShot?.eventId])
  // Escape closes the popup, wherever the focus is
  useEffect(() => {
    if (!openShot) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHoveredShot(null)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [openShot])
  useEffect(() => {
    if (!openShot) return
    const key = `${gameData.id}:${openShot.eventId}`
    if (reportedShotsRef.current.has(key)) return
    const timer = setTimeout(() => {
      reportedShotsRef.current.add(key)
      capturePlayEvent('shot_detail_opened', playRef(openShot))
    }, 800)
    return () => clearTimeout(timer)
    // Only a different shot restarts the wait, not a refresh of the game data
  }, [openShot?.eventId, gameData.id])

  /** Every other marker's place on screen, read from the chart as it is drawn now */
  const markersOnScreen = (except: ShotEvent): Point[] => {
    const svg = chartSvgRef.current
    if (!svg) return []
    const rect = svg.getBoundingClientRect()
    const viewBox = svg.viewBox.baseVal
    if (!rect.width || !viewBox.width) return []
    return drawnShotsRef.current.filter((other) => other.eventId !== except.eventId).map((other) => {
      const { cx, cy } = transformCoordinates(other.xCoord, other.yCoord)
      return { x: rect.left + ((cx - viewBox.x) / viewBox.width) * rect.width, y: rect.top + ((cy - viewBox.y) / viewBox.height) * rect.height }
    })
  }

  /**
   * `immediate` is for a tap or click, which is intent already. A pointer resting on a marker is not,
   * so its popup waits a moment, and a pointer passing over markers on its way elsewhere opens nothing.
   */
  const handleShotHover = (shot: ShotEvent | null, clientX?: number, clientY?: number, immediate = false) => {
    // Clear any pending hide timeout, and any popup still waiting to open
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current)
      hideTimeoutRef.current = null
    }
    if (showTimeoutRef.current) {
      clearTimeout(showTimeoutRef.current)
      showTimeoutRef.current = null
      pendingShotIdRef.current = null
    }

    if (shot && !immediate && openShotIdRef.current === shot.eventId) return

    if (shot && !immediate && typeof window !== 'undefined' && window.innerWidth >= 768) {
      const wait = openShotIdRef.current === null ? HOVER_OPEN_DELAY_MS : HOVER_SWITCH_DELAY_MS
      pendingShotIdRef.current = shot.eventId
      showTimeoutRef.current = setTimeout(() => {
        showTimeoutRef.current = null
        pendingShotIdRef.current = null
        handleShotHover(shot, clientX, clientY, true)
      }, wait)
      return
    }

    if (!shot) {
      // On mobile, don't auto-hide - let user tap elsewhere to dismiss
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768
      if (isMobile) {
        // Don't hide automatically on mobile
        return
      }
      // Desktop: delay hiding to allow moving to tooltip
      hideTimeoutRef.current = setTimeout(() => {
        if (!isTooltipHovered) {
          setHoveredShot(null)
        }
      }, HOVER_CLOSE_DELAY_MS)
      return
    }

    const playerName = shot.playerId 
      ? getPlayerName(shot.playerId, gameData.rosterSpots || [])
      : 'Unknown'
    
    // Get team information
    const team = shot.teamId === gameData.awayTeam?.id 
      ? gameData.awayTeam 
      : gameData.homeTeam
    const teamLogo = team?.logo || team?.darkLogo
    const teamName = team?.name?.default || team?.commonName?.default
    const teamAbbrev = team?.abbrev
    const sideColors = scorebugColors(gameData.awayTeam?.abbrev, gameData.homeTeam?.abbrev)
    const teamColor = shot.teamId === gameData.awayTeam?.id ? sideColors.away : sideColors.home
    
    // Get player headshot
    const player = (gameData.rosterSpots || []).find((spot: any) => spot.playerId === shot.playerId)
    const playerHeadshot = player?.headshot
    
    // Get assist names for goals
    const assistNames = shot.assists?.map(assist => 
      getPlayerName(assist.playerId, gameData.rosterSpots || [])
    ).filter(name => name !== 'Unknown')
    
    // Get goalie name
    const goalieInNetName = shot.goalieInNetId 
      ? getPlayerName(shot.goalieInNetId, gameData.rosterSpots || [])
      : undefined
    
    setHoveredShot({
      shot,
      x: clientX || 0,
      y: clientY || 0,
      playerName,
      teamLogo,
      teamName,
      teamAbbrev,
      teamColor,
      playerHeadshot,
      assistNames,
      goalieInNetName,
      nearby: markersOnScreen(shot),
    })
  }

  // The pointer left a marker before its popup opened, so it never opens
  const handleMarkerLeave = (shot: ShotEvent) => {
    if (pendingShotIdRef.current !== shot.eventId || !showTimeoutRef.current) return
    clearTimeout(showTimeoutRef.current)
    showTimeoutRef.current = null
    pendingShotIdRef.current = null
  }

  const handleTooltipMouseEnter = () => {
    setIsTooltipHovered(true)
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current)
      hideTimeoutRef.current = null
    }
  }

  const handleTooltipMouseLeave = () => {
    setIsTooltipHovered(false)
    // A short wait, so crossing the gap back to a marker does not close it
    if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current)
    hideTimeoutRef.current = setTimeout(() => setHoveredShot(null), HOVER_CLOSE_DELAY_MS)
  }

  const sectionRef = useSectionView<HTMLDivElement>('shot_chart', gameData)
  const statisticsRef = useSectionView<HTMLDivElement>('statistics', gameData)
  const trackFilter = (filter: FilterChange['filter'], value: string, enabled?: boolean) => {
    fromLinkRef.current = false
    captureFilterChanged(gameData, { surface: 'shot_chart', filter, value, enabled })
  }

  useEffect(() => {
    if (!linkedView) return
    captureViewLinkOpened(gameData, 'shot_chart')
    // Waits for the header above to take its place
    const timer = setTimeout(() => document.getElementById('shot-chart')?.scrollIntoView({ block: 'start' }), 600)
    return () => clearTimeout(timer)
  }, [])

  // Clear filters to defaults
  const handleClearFilters = () => {
    trackFilter('result', 'all', true)
    setSelectedTeam(undefined)
    setSelectedPeriod(undefined)
    setSelectedResults([...SHOT_RESULTS]) // Every kind of shot shows again, as on a first visit
    setMarkerScale(1.5)
    
    // Clear from localStorage
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('shotChartPreferences')
      } catch (error) {
        console.error('Failed to clear shot chart preferences:', error)
      }
    }
  }

  // Save preferences to localStorage whenever they change
  React.useEffect(() => {
    if (typeof window === 'undefined' || fromLinkRef.current) return
    
    try {
      const preferences = {
        selectedResults,
        markerScale,
      }
      localStorage.setItem('shotChartPreferences', JSON.stringify(preferences))
    } catch (error) {
      console.error('Failed to save shot chart preferences:', error)
    }
  }, [selectedResults, markerScale])

  // Cleanup timeout on unmount
  React.useEffect(() => {
    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current)
      }
    }
  }, [])

  // Apply filters for display (includes result type filter)
  const filteredShots = useMemo(() => {
    let shots = allShots
    shots = filterShotsByTeam(shots, selectedTeam)
    shots = filterShotsByPeriod(shots, selectedPeriod)
    shots = filterShotsByResult(shots, selectedResults)
    return shots
  }, [allShots, selectedTeam, selectedPeriod, selectedResults])

  useEffect(() => {
    drawnShotsRef.current = filteredShots
  }, [filteredShots])

  // Apply filters for stats (excludes result type filter so stats show all shot types)
  const shotsForStats = useMemo(() => {
    let shots = allShots
    shots = filterShotsByTeam(shots, selectedTeam)
    shots = filterShotsByPeriod(shots, selectedPeriod)
    // Don't filter by result type for stats
    return shots
  }, [allShots, selectedTeam, selectedPeriod])

  // Calculate statistics from all shot types (not filtered by result)
  const _stats = useMemo(() => calculateStats(shotsForStats), [shotsForStats])
  
  // Check if any filters are active that affect stats (team or period filters)
  // Result type filter is excluded since stats now show all shot types regardless
  const hasActiveFilters = selectedTeam !== undefined || selectedPeriod !== undefined
  
  // Get team names
  const awayTeamName = gameData.awayTeam ? formatTeamFullName(gameData.awayTeam) : 'Away'
  const homeTeamName = gameData.homeTeam ? formatTeamFullName(gameData.homeTeam) : 'Home'

  // Get unique periods
  const periods = useMemo(() => {
    const periodSet = new Set(allShots.map(s => s.period))
    return Array.from(periodSet).sort((a, b) => a - b)
  }, [allShots])

  const chartRef = React.useRef<HTMLDivElement>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const closeExport = React.useCallback(() => setExportOpen(false), [])

  // What is on the chart, as fixed values for analytics
  const exportView = () => ({
    team: [gameData.awayTeam, gameData.homeTeam].find((t) => t?.id === selectedTeam)?.abbrev ?? 'all',
    period: selectedPeriod ? String(selectedPeriod) : 'all',
    shots: [...new Set(selectedResults)].sort().join(',') || 'none',
  })

  const buildExport = ({ size, legend, stats }: ExportOptions) => {
    const [rink, overlay] = Array.from(chartRef.current?.querySelectorAll<SVGSVGElement>(':scope > svg') ?? [])
    if (!rink || !overlay) return null
    const away = gameData.awayTeam?.abbrev ?? 'Away'
    const home = gameData.homeTeam?.abbrev ?? 'Home'
    const started = ['LIVE', 'CRIT'].includes(gameData.gameState) || isFinalGameState(gameData.gameState)
    const [period, clock] = (started ? getShareGameStatus(gameData) : 'Scheduled').split(' - ')
    const colors = scorebugColors(away, home)
    const side = (info: any, abbrev: string, fill: string) => ({
      abbrev,
      color: fill,
      score: info?.score ?? 0,
      note: started ? `${info?.sog ?? 0} SOG` : info?.record,
      logo: info?.logo || info?.darkLogo,
    })
    return buildShotChartSvg(rink, overlay, {
      away: side(gameData.awayTeam, away, colors.away),
      home: side(gameData.homeTeam, home, colors.home),
      period,
      clock,
    }, size, {
      legend: legend
        ? [
            { abbrev: gameData.awayTeam?.abbrev ?? '', color: colors.away },
            { abbrev: gameData.homeTeam?.abbrev ?? '', color: colors.home },
          ]
        : undefined,
      // The same shots and counts as the cards on the page
      stats: stats
        ? [gameData.awayTeam, gameData.homeTeam].map((team, index) => ({
            ...teamShotStats(shotsForStats, team, hasActiveFilters),
            name: index ? homeTeamName : awayTeamName,
            logo: team?.logo || team?.darkLogo,
          }))
        : undefined,
    })
  }

  const legendColors = scorebugColors(gameData.awayTeam?.abbrev, gameData.homeTeam?.abbrev)

  return (
    <div ref={sectionRef} id="shot-chart" className={`flex scroll-mt-20 flex-col gap-4 ${className}`}>
      {/* Filters and Legend */}
      <div className="bg-muted/50 p-3 sm:p-4 rounded-lg">
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
          {/* Filter Controls */}
          <div className="flex flex-col gap-3 flex-1">
            {/* Row 1: Team and Period Filters */}
            <div className="flex flex-wrap gap-2 items-center text-sm">
              {/* Team Filter */}
              <div className="flex gap-2 items-center">
                <label className="text-sm font-medium whitespace-nowrap">Team:</label>
                <select
                  value={selectedTeam || ''}
                  onChange={(e) => {
                    const id = e.target.value ? Number(e.target.value) : undefined
                    const team = [gameData.awayTeam, gameData.homeTeam].find((t) => t?.id === id)
                    trackFilter('team', team?.abbrev ?? 'all')
                    setSelectedTeam(id)
                  }}
                  className="px-3 py-1.5 rounded-md border bg-background text-sm cursor-pointer"
                >
                  <option value="">Both Teams</option>
                  <option value={gameData.awayTeam?.id}>{awayTeamName}</option>
                  <option value={gameData.homeTeam?.id}>{homeTeamName}</option>
                </select>
              </div>

              {/* Period Filter */}
              <div className="flex gap-2 items-center">
                <label className="text-sm font-medium whitespace-nowrap">Period:</label>
                <select
                  value={selectedPeriod || ''}
                  onChange={(e) => {
                    trackFilter('period', e.target.value || 'all')
                    setSelectedPeriod(e.target.value ? Number(e.target.value) : undefined)
                  }}
                  className="px-3 py-1.5 rounded-md border bg-background text-sm cursor-pointer"
                >
                  <option value="">All Periods</option>
                  {periods.map(period => (
                    <option key={period} value={period}>
                      {formatPeriodLabel(period, gameData)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 2: Show Checkboxes */}
            <div className="flex flex-wrap gap-2 items-center text-sm">
              <label className="basis-full sm:basis-auto text-sm font-medium whitespace-nowrap">Show:</label>
              <div className="flex flex-nowrap items-center gap-x-1 min-[360px]:gap-x-3 sm:gap-x-2 whitespace-nowrap">
                <label className="flex items-center gap-1 min-[360px]:gap-1.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedResults.includes('goal')}
                    onChange={(e) => {
                      trackFilter('result', 'goal', e.target.checked)
                      if (e.target.checked) {
                        setSelectedResults([...selectedResults, 'goal'])
                      } else {
                        setSelectedResults(selectedResults.filter(r => r !== 'goal'))
                      }
                    }}
                    className="rounded w-4 h-4 cursor-pointer"
                  />
                  Goals
                </label>
                <label className="flex items-center gap-1 min-[360px]:gap-1.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedResults.includes('shot-on-goal')}
                    onChange={(e) => {
                      trackFilter('result', 'shot-on-goal', e.target.checked)
                      if (e.target.checked) {
                        setSelectedResults([...selectedResults, 'shot-on-goal'])
                      } else {
                        setSelectedResults(selectedResults.filter(r => r !== 'shot-on-goal'))
                      }
                    }}
                    className="rounded w-4 h-4 cursor-pointer"
                  />
                  Shots
                </label>
                <label className="flex items-center gap-1 min-[360px]:gap-1.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedResults.includes('missed-shot') || selectedResults.includes('blocked-shot')}
                    onChange={(e) => {
                      trackFilter('result', 'miss-block', e.target.checked)
                      if (e.target.checked) {
                        setSelectedResults([...selectedResults, 'missed-shot', 'blocked-shot'])
                      } else {
                        setSelectedResults(selectedResults.filter(r => r !== 'missed-shot' && r !== 'blocked-shot'))
                      }
                    }}
                    className="rounded w-4 h-4 cursor-pointer"
                  />
                  Miss/Block
                </label>
              </div>
            </div>

            {/* Row 3: Marker Size and Clear Button */}
            <div className="flex flex-wrap gap-3 items-center text-sm">
              {/* Marker Size Slider */}
              <div className="flex items-center gap-2 min-w-[180px] flex-1 max-w-[280px]">
                <label className="text-sm font-medium whitespace-nowrap">Marker Size:</label>
                <input
                  type="range"
                  min="0.5"
                  max="3"
                  step="0.1"
                  value={markerScale}
                  onChange={(e) => {
                    fromLinkRef.current = false
                    setMarkerScale(Number(e.target.value))
                  }}
                  className="flex-1 h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <span className="text-xs text-muted-foreground w-8 text-right tabular-nums">
                  {markerScale.toFixed(1)}x
                </span>
              </div>

              {/* Clear Filters Button */}
              <button
                onClick={handleClearFilters}
                className="px-3 py-1.5 text-sm font-medium rounded-md border border-border hover:bg-muted transition-colors whitespace-nowrap"
                title="Clear all filters and reset to defaults"
              >
                Clear Filters
              </button>
            </div>
          </div>

          {/* Legend - Right Side on Desktop, Below on Mobile */}
          <div className="flex items-center justify-center lg:justify-end lg:border-l lg:border-border/50 lg:pl-6">
            <div className="flex flex-col gap-2 text-xs">
              {/* Away Team */}
              <div className="flex items-center gap-2">
                <span className="font-medium text-muted-foreground min-w-[3ch]">{gameData.awayTeam?.abbrev || 'Away'}:</span>
                <div className="flex items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 32 32" className="shrink-0">
                    {goalStarPolygons(16, 16, 12, 'away', legendColors.away)}
                  </svg>
                  <span>Goal</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 32 32" className="shrink-0">
                    <circle 
                      cx="16" 
                      cy="16" 
                      r="8" 
                      fill={legendColors.away} 
                      stroke="#FFFFFF" 
                      strokeWidth="2" 
                    />
                  </svg>
                  <span>Shot</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 32 32" className="shrink-0">
                    <line 
                      x1="8" 
                      y1="8" 
                      x2="24" 
                      y2="24" 
                      stroke={legendColors.away} 
                      strokeWidth="3" 
                      strokeLinecap="round" 
                    />
                    <line 
                      x1="8" 
                      y1="24" 
                      x2="24" 
                      y2="8" 
                      stroke={legendColors.away} 
                      strokeWidth="3" 
                      strokeLinecap="round" 
                    />
                  </svg>
                  <span>Miss/Block</span>
                </div>
              </div>

              {/* Home Team */}
              <div className="flex items-center gap-2">
                <span className="font-medium text-muted-foreground min-w-[3ch]">{gameData.homeTeam?.abbrev || 'Home'}:</span>
                <div className="flex items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 32 32" className="shrink-0">
                    {goalStarPolygons(16, 16, 12, 'home', legendColors.home)}
                  </svg>
                  <span>Goal</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 32 32" className="shrink-0">
                    <circle 
                      cx="16" 
                      cy="16" 
                      r="8" 
                      fill={legendColors.home} 
                      stroke="#FFFFFF" 
                      strokeWidth="2" 
                    />
                  </svg>
                  <span>Shot</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 32 32" className="shrink-0">
                    <line 
                      x1="8" 
                      y1="8" 
                      x2="24" 
                      y2="24" 
                      stroke={legendColors.home} 
                      strokeWidth="3" 
                      strokeLinecap="round" 
                    />
                    <line 
                      x1="8" 
                      y1="24" 
                      x2="24" 
                      y2="8" 
                      stroke={legendColors.home} 
                      strokeWidth="3" 
                      strokeLinecap="round" 
                    />
                  </svg>
                  <span>Miss/Block</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Shot Chart Visualization */}
      <div className="relative w-full">
        <div ref={chartRef} className="relative w-full">
          <NHLEdgeHockeyRink
            centerIceLogo={showCenterLogo ? centerIceLogo : undefined}
            centerIceLogoHeight={358}
            centerIceLogoWidth={400}
            className="w-full h-auto"
            iceTexturePattern="none"
            // Faded so red shot and goal markers stand apart from the red paint
            markingsOpacity={SHOT_CHART_MARKINGS_OPACITY}
          />
          <svg
            xmlns="http://www.w3.org/2000/svg"
            ref={chartSvgRef}
            viewBox="-75 -75 2550 1170"
            className="w-full h-auto absolute top-0 left-0 pointer-events-none"
            onClick={(e) => {
              // Smart tap detection: find nearest marker if tap is close enough
              const svg = e.currentTarget as SVGSVGElement
              const rect = svg.getBoundingClientRect()
              const viewBox = svg.viewBox.baseVal
              
              // Convert screen coordinates to SVG coordinates
              const scaleX = viewBox.width / rect.width
              const scaleY = viewBox.height / rect.height
              const svgX = (e.clientX - rect.left) * scaleX + viewBox.x
              const svgY = (e.clientY - rect.top) * scaleY + viewBox.y
              
              // Find nearest marker within 100 SVG units (≈75px on mobile)
              let nearestShot: ShotEvent | null = null
              let minDistance = 100 // Maximum search radius
              
              filteredShots.forEach(shot => {
                const { cx, cy } = transformCoordinates(shot.xCoord, shot.yCoord)
                const distance = Math.sqrt(Math.pow(svgX - cx, 2) + Math.pow(svgY - cy, 2))
                
                if (distance < minDistance) {
                  minDistance = distance
                  nearestShot = shot
                }
              })
              
              if (nearestShot) {
                // Found a nearby marker - show its tooltip
                handleShotHover(nearestShot, e.clientX, e.clientY, true)
              } else {
                // No nearby markers - dismiss tooltip
                setHoveredShot(null)
              }
            }}
          >
            {/* Background rect to capture clicks on empty space */}
            <rect
              x="-75"
              y="-75"
              width="2550"
              height="1170"
              fill="transparent"
              style={{ pointerEvents: 'all' }}
            />
            <ShotChartOverlay
              shots={filteredShots}
              rosterSpots={gameData.rosterSpots}
              gameData={gameData}
              showTooltips={true}
              onShotHover={handleShotHover}
              onMarkerLeave={handleMarkerLeave}
              markerScale={markerScale}
              selectedShot={hoveredShot?.shot || null}
            />
          </svg>
        </div>
        
        <div className="mt-2 flex justify-center gap-2">
          <ShareViewButton
            label="Share"
            game={gameData}
            surface="shot_chart"
            filters={() => ({
              team: [gameData.awayTeam, gameData.homeTeam].find((t) => t?.id === selectedTeam)?.abbrev,
              period: selectedPeriod,
              show: SHOT_RESULTS.filter((r) => selectedResults.includes(r)),
            })}
          />
          <button
            type="button"
            onClick={() => {
              setHoveredShot(null)
              setExportOpen(true)
              captureShotChartPreviewed(gameData, exportView())
            }}
            className="inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border px-4 text-sm font-medium transition-colors hover:bg-muted"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export
          </button>
        </div>
        {belowChart}
        {exportOpen && (
          <ShotChartExportDialog
            build={buildExport}
            fileName={(format) => exportFileName(gameData.gameDate, gameData.awayTeam?.abbrev ?? 'Away', gameData.homeTeam?.abbrev ?? 'Home', format)}
            onExported={(format, { size, legend, stats }, method) =>
              captureShotChartExported(gameData, { format, scorebug: size, legend, stats, method, ...exportView() })
            }
            onClose={closeExport}
          />
        )}

        {/* Render tooltip outside SVG */}
        {hoveredShot && (
          <ShotTooltip
            shot={hoveredShot.shot}
            playerName={hoveredShot.playerName}
            teamLogo={hoveredShot.teamLogo}
            teamName={hoveredShot.teamName}
            teamAbbrev={hoveredShot.teamAbbrev}
            teamColor={hoveredShot.teamColor}
            playerHeadshot={hoveredShot.playerHeadshot}
            assistNames={hoveredShot.assistNames}
            goalieInNetName={hoveredShot.goalieInNetName}
            gameData={gameData}
            onWatchReplay={() => {
              if (hoveredShot.shot.highlightClipId) {
                // Construct NHL embed URL from clip ID
                const embedUrl = `https://players.brightcove.net/6415718365001/EXtG1xJ7H_default/index.html?videoId=${hoveredShot.shot.highlightClipId}`
                setVideoOverlay({
                  url: embedUrl,
                  playerName: hoveredShot.playerName,
                  teamAbbrev: hoveredShot.teamAbbrev,
                  play: playRef(hoveredShot.shot),
                })
              }
            }}
            visible={true}
            shareButton={<SharePlayButton play={playRef(hoveredShot.shot)} title={`${hoveredShot.teamAbbrev ?? ''} ${hoveredShot.shot.result.replace(/-/g, ' ')} by ${hoveredShot.playerName}`.trim()} />}
            avoid={hoveredShot.nearby}
            x={hoveredShot.x}
            y={hoveredShot.y}
            onMouseEnter={handleTooltipMouseEnter}
            onMouseLeave={handleTooltipMouseLeave}
            onDismiss={() => setHoveredShot(null)}
          />
        )}
        
        {/* Video Overlay */}
        {videoOverlay && (
          <VideoOverlay
            videoUrl={videoOverlay.url}
            playerName={videoOverlay.playerName}
            teamAbbrev={videoOverlay.teamAbbrev}
            play={videoOverlay.play}
            onClose={() => setVideoOverlay(null)}
          />
        )}
      </div>

      {/* Statistics - Shared component */}
      <div ref={statisticsRef}>
        <ShotStatistics 
          gameData={gameData}
          shotsForStats={shotsForStats}
          hasActiveFilters={hasActiveFilters}
        />
      </div>

    </div>
  )
}
