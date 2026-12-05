/**
 * Utility functions for parsing and transforming shot chart data from NHL EDGE API
 */
import { excludeShootoutAttempts } from '@/lib/utils/shootout'

/**
 * Check if a game has location data (coordinates) for shot events
 * Games before ~2007 typically don't have xCoord/yCoord data
 */
export function hasLocationData(gameData: any): boolean {
  const plays = gameData?.plays || []
  const shotEvents = plays.filter((play: any) => 
    ['shot-on-goal', 'missed-shot', 'blocked-shot', 'goal'].includes(play.typeDescKey)
  )
  
  // Check if any shot events have coordinate data
  return shotEvents.some((play: any) => 
    play.details?.xCoord !== undefined && play.details?.yCoord !== undefined
  )
}

export interface ShotEvent {
  xCoord: number
  yCoord: number
  period: number
  teamId: number
  playerId?: number
  result: 'goal' | 'shot-on-goal' | 'missed-shot' | 'blocked-shot'
  time: string
  timeRemaining?: string
  shotType?: string
  zone?: string
  eventId: number
  situationCode?: string
  distance?: number
  angle?: number
  assists?: Array<{ playerId: number; assistType: string }>
  goalieInNetId?: number
  highlightClipId?: number
}

export interface TeamInfo {
  id: number
  name: string
  abbrev: string
  color: string
}

/**
 * Calculate shot distance from coordinates to center of net
 * NHL rink coordinates: x ranges from -100 to 100, y ranges from -42.5 to 42.5
 * Net is at x = 89 (offensive zone) or x = -89 (defensive zone)
 * 
 * @param x - X coordinate of shot
 * @param y - Y coordinate of shot
 * @returns Distance in feet
 */
function calculateShotDistance(x: number, y: number): number {
  // Determine which net the shot is towards (shots are always towards opponent's net)
  // Positive x values are shots towards the right net (x = 89)
  // Negative x values would be towards the left net (x = -89)
  const netX = x > 0 ? 89 : -89
  const netY = 0 // Center of net
  
  // Calculate Euclidean distance
  const distance = Math.sqrt(Math.pow(x - netX, 2) + Math.pow(y - netY, 2))
  
  // Round to 1 decimal place
  return Math.round(distance * 10) / 10
}

/**
 * Calculate shot angle from coordinates to net
 * Angle is measured from the goal line (0° = directly in front, 90° = from the boards)
 * 
 * @param x - X coordinate of shot
 * @param y - Y coordinate of shot
 * @returns Angle in degrees (0-90)
 */
function calculateShotAngle(x: number, y: number): number {
  // Determine which net the shot is towards
  const netX = x > 0 ? 89 : -89
  const netY = 0
  
  // Calculate angle using arctangent
  // Angle from center of net to shot location
  const angleRad = Math.atan2(Math.abs(y - netY), Math.abs(netX - x))
  const angleDeg = angleRad * (180 / Math.PI)
  
  // Round to 1 decimal place
  return Math.round(angleDeg * 10) / 10
}

/**
 * Parse all shot events from NHL EDGE play-by-play data
 * @param gameJSON - Complete NHL EDGE game data
 * @returns Array of parsed shot events
 */
export function parseShotsFromEdge(gameJSON: any): ShotEvent[] {
  const plays = excludeShootoutAttempts(gameJSON).plays || []
  const relevantTypes = ['shot-on-goal', 'missed-shot', 'blocked-shot', 'goal']

  return plays
    .filter((ev: any) => relevantTypes.includes(ev.typeDescKey))
    .map((ev: any) => {
      const details = ev.details || {}
      const xCoord = details.xCoord
      const yCoord = details.yCoord
      
      return {
        xCoord,
        yCoord,
        period: ev.periodDescriptor?.number,
        teamId: details.eventOwnerTeamId,
        playerId: details.shootingPlayerId || details.scoringPlayerId,
        result: ev.typeDescKey === 'goal' ? 'goal' : ev.typeDescKey,
        time: ev.timeInPeriod,
        timeRemaining: ev.timeRemaining,
        shotType: details.shotType,
        zone: details.zoneCode || '',
        eventId: ev.eventId,
        situationCode: ev.situationCode,
        distance: xCoord !== undefined && yCoord !== undefined ? calculateShotDistance(xCoord, yCoord) : undefined,
        angle: xCoord !== undefined && yCoord !== undefined ? calculateShotAngle(xCoord, yCoord) : undefined,
        assists: details.assist1PlayerId ? [
          { playerId: details.assist1PlayerId, assistType: 'primary' },
          ...(details.assist2PlayerId ? [{ playerId: details.assist2PlayerId, assistType: 'secondary' }] : [])
        ] : undefined,
        goalieInNetId: details.goalieInNetId,
        highlightClipId: details.highlightClip,
      }
    })
    .filter((shot: ShotEvent) => 
      shot.xCoord !== undefined && 
      shot.yCoord !== undefined
    )
}

/**
 * Transform NHL EDGE coordinates to SVG rink coordinates
 * NHL EDGE uses a coordinate system where:
 * - x ranges from -100 to 100 (left to right)
 * - y ranges from -42.5 to 42.5 (bottom to top)
 * 
 * SVG rink viewBox is: -75 -75 2550 1170
 * Actual rink dimensions: 2400 x 1020
 * 
 * @param x - NHL EDGE x coordinate
 * @param y - NHL EDGE y coordinate
 * @returns SVG coordinates {cx, cy}
 */
export function transformCoordinates(x: number, y: number): { cx: number; cy: number } {
  // NHL EDGE coordinate system to SVG transformation
  // x: -100 to 100 maps to 0 to 2400
  // y: -42.5 to 42.5 maps to 0 to 1020 (inverted)
  
  const cx = ((x + 100) / 200) * 2400
  const cy = ((42.5 - y) / 85) * 1020  // Invert y-axis
  
  return { cx, cy }
}

/**
 * Standardized color scheme for shot markers
 * Provides clear visual distinction regardless of team colors
 */
const STANDARD_COLORS = {
  home: {
    goal: '#2E7D32',        // Dark green
    shotOnGoal: '#1976D2',  // Blue
    missed: '#757575',      // Gray
  },
  away: {
    goal: '#C62828',        // Dark red
    shotOnGoal: '#F57C00',  // Orange
    missed: '#424242',      // Dark gray
  }
}

/**
 * Get standardized color based on home/away status and shot result
 * This provides consistent, high-contrast colors regardless of team colors
 * @param homeTeamId - Home team ID
 * @param shotTeamId - Team ID of the shot
 * @param shotResult - Result of the shot
 * @returns Color string
 */
export function getStandardizedShotColor(
  homeTeamId: number,
  shotTeamId: number,
  shotResult: 'goal' | 'shot-on-goal' | 'missed-shot' | 'blocked-shot'
): string {
  const isHomeTeam = shotTeamId === homeTeamId
  const colorSet = isHomeTeam ? STANDARD_COLORS.home : STANDARD_COLORS.away
  
  if (shotResult === 'goal') {
    return colorSet.goal
  } else if (shotResult === 'shot-on-goal') {
    return colorSet.shotOnGoal
  } else {
    // missed-shot or blocked-shot
    return colorSet.missed
  }
}

/**
 * Get player name from roster
 */
export function getPlayerName(playerId: number, rosterSpots: any[]): string {
  const player = rosterSpots.find((spot: any) => spot.playerId === playerId)
  if (!player) return 'Unknown'
  
  const firstName = player.firstName?.default || ''
  const lastName = player.lastName?.default || ''
  return `${firstName} ${lastName}`.trim()
}

/**
 * Filter shots by team
 */
export function filterShotsByTeam(shots: ShotEvent[], teamId?: number): ShotEvent[] {
  if (!teamId) return shots
  return shots.filter(shot => shot.teamId === teamId)
}

/**
 * Filter shots by period
 */
export function filterShotsByPeriod(shots: ShotEvent[], period?: number): ShotEvent[] {
  if (!period) return shots
  return shots.filter(shot => shot.period === period)
}

/**
 * Filter shots by result type
 */
export function filterShotsByResult(
  shots: ShotEvent[], 
  results?: Array<'goal' | 'shot-on-goal' | 'missed-shot' | 'blocked-shot'>
): ShotEvent[] {
  if (!results) return shots
  if (results.length === 0) return [] // No filters selected = no shots shown
  return shots.filter(shot => results.includes(shot.result))
}

export function getGoalStarPoints(cx: number, cy: number, outerRadius: number) {
  return Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? outerRadius : outerRadius * 0.45
    const angle = (index * Math.PI) / 5 - Math.PI / 2
    return `${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`
  }).join(' ')
}
