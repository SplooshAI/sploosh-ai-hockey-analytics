/**
 * ShotChartOverlay - Renders shot markers on top of the NHL rink
 * 
 * Displays shots, goals, and missed shots with different visual markers:
 * - Goals: Stars dressed like sweaters, solid at home and white with team trim on the road
 * - Shots on goal: Filled circles
 * - Missed/Blocked shots: Circles with dashed stroke
 * 
 * @example
 * <ShotChartOverlay
 *   shots={parsedShots}
 *   rosterSpots={gameData.rosterSpots}
 *   showTooltips={true}
 * />
 */

import { goalStarPolygons, type GoalSide } from '@/lib/utils/goal-star'
import { scorebugColors } from '@/lib/utils/scorebug-style'
import * as React from 'react'
import { transformCoordinates, getPlayerName, type ShotEvent } from '@/lib/utils/shot-chart-utils'
import { formatPeriodLabel, formatGameTime } from '@/lib/utils/formatters'

interface ShotChartOverlayProps {
  /** Array of shot events to display */
  shots: ShotEvent[]
  /** Roster information for player names */
  rosterSpots?: any[]
  /** Game data for team logos */
  gameData?: any
  /** Whether to show tooltips on hover */
  showTooltips?: boolean
  /** Optional className for styling */
  className?: string
  /** Callback when shot is hovered */
  onShotHover?: (shot: ShotEvent | null, clientX?: number, clientY?: number, immediate?: boolean) => void
  /** The pointer left a marker, selected or not, so a popup still waiting to open for it can be dropped */
  onMarkerLeave?: (shot: ShotEvent) => void
  /** Scale factor for marker sizes */
  markerScale?: number
  /** Currently selected shot to highlight */
  selectedShot?: ShotEvent | null
}

/**
 * Renders a star shape for goals
 */
const GoalMarker: React.FC<{
  cx: number
  cy: number
  color: string
  side: GoalSide
  shot: ShotEvent
  tooltip?: string
  onMouseEnter?: (e: React.MouseEvent | React.TouchEvent) => void
  onMouseLeave?: (shot: ShotEvent) => void
  scale?: number
}> = ({ cx, cy, color, side, shot, tooltip, onMouseEnter, onMouseLeave, scale = 1 }) => {
  const [isHovered, setIsHovered] = React.useState(false)
  const radius = 20 * scale * (isHovered ? 1.25 : 1)

  return (
    <g>
      {/* Invisible larger touch target for mobile - 60 SVG units (≈44px on screen) */}
      <circle
        data-export="skip"
        cx={cx}
        cy={cy}
        r={60}
        fill={isHovered ? 'rgba(255, 255, 255, 0.1)' : 'transparent'}
        className="cursor-pointer transition-all"
        style={{ pointerEvents: 'all' }}
        onMouseEnter={(e) => {
          setIsHovered(true)
          onMouseEnter?.(e)
        }}
        onMouseLeave={() => {
          setIsHovered(false)
          onMouseLeave?.(shot)
        }}
        onTouchStart={(e) => {
          e.preventDefault()
          setIsHovered(true)
          onMouseEnter?.(e)
        }}
        onTouchEnd={(e) => {
          e.preventDefault()
          setIsHovered(false)
          onMouseLeave?.(shot)
        }}
      >
        {tooltip && <title>{tooltip}</title>}
      </circle>
      <g className="pointer-events-none" style={{ filter: isHovered ? `drop-shadow(0 0 8px ${color})` : 'none' }}>
        {goalStarPolygons(cx, cy, radius, side, color)}
      </g>
    </g>
  )
}

/**
 * Renders a circle for shots on goal
 */
const ShotMarker: React.FC<{
  cx: number
  cy: number
  color: string
  shot: ShotEvent
  tooltip?: string
  onMouseEnter?: (e: React.MouseEvent | React.TouchEvent) => void
  onMouseLeave?: (shot: ShotEvent) => void
  scale?: number
}> = ({ cx, cy, color, shot, tooltip, onMouseEnter, onMouseLeave, scale = 1 }) => {
  const [isHovered, setIsHovered] = React.useState(false)
  const baseRadius = 12 * scale

  const handleInteraction = (e: React.MouseEvent | React.TouchEvent) => {
    setIsHovered(true)
    onMouseEnter?.(e)
  }

  const handleInteractionEnd = () => {
    setIsHovered(false)
    onMouseLeave?.(shot)
  }
  
  return (
    <g>
      {/* Invisible larger touch target for mobile - 60 SVG units (≈44px on screen) */}
      <circle
        data-export="skip"
        cx={cx}
        cy={cy}
        r={60}
        fill={isHovered ? 'rgba(255, 255, 255, 0.1)' : 'transparent'}
        className="cursor-pointer transition-all"
        style={{ pointerEvents: 'all' }}
        onMouseEnter={handleInteraction}
        onMouseLeave={handleInteractionEnd}
        onTouchStart={(e) => {
          e.preventDefault()
          handleInteraction(e)
        }}
        onTouchEnd={(e) => {
          e.preventDefault()
          handleInteractionEnd()
        }}
      >
        {tooltip && <title>{tooltip}</title>}
      </circle>
      {/* Visual shot marker */}
      <circle
        cx={cx}
        cy={cy}
        r={isHovered ? baseRadius * 1.2 : baseRadius}
        fill={color}
        stroke="#FFFFFF"
        strokeWidth={isHovered ? 3 : 2}
        className="pointer-events-none transition-all duration-200"
        style={{ filter: isHovered ? `drop-shadow(0 0 6px ${color})` : 'none' }}
      />
    </g>
  )
}

/**
 * Renders an X mark for missed or blocked shots
 */
const MissedShotMarker: React.FC<{
  cx: number
  cy: number
  color: string
  shot: ShotEvent
  tooltip?: string
  onMouseEnter?: (e: React.MouseEvent | React.TouchEvent) => void
  onMouseLeave?: (shot: ShotEvent) => void
  scale?: number
}> = ({ cx, cy, color, shot, tooltip, onMouseEnter, onMouseLeave, scale = 1 }) => {
  const [isHovered, setIsHovered] = React.useState(false)
  const baseSize = 11 * scale
  const size = isHovered ? baseSize * 1.27 : baseSize

  const handleInteraction = (e: React.MouseEvent | React.TouchEvent) => {
    setIsHovered(true)
    onMouseEnter?.(e)
  }

  const handleInteractionEnd = () => {
    setIsHovered(false)
    onMouseLeave?.(shot)
  }
  
  return (
    <g>
      {/* Invisible larger touch target for mobile - 60 SVG units (≈44px on screen) */}
      <circle
        data-export="skip"
        cx={cx}
        cy={cy}
        r={60}
        fill={isHovered ? 'rgba(255, 255, 255, 0.1)' : 'transparent'}
        className="cursor-pointer transition-all"
        style={{ pointerEvents: 'all' }}
        onMouseEnter={handleInteraction}
        onMouseLeave={handleInteractionEnd}
        onTouchStart={(e) => {
          e.preventDefault()
          handleInteraction(e)
        }}
        onTouchEnd={(e) => {
          e.preventDefault()
          handleInteractionEnd()
        }}
      >
        {tooltip && <title>{tooltip}</title>}
      </circle>
      {/* Visual X marker */}
      <g 
        className="pointer-events-none transition-all duration-200"
        style={{ filter: isHovered ? `drop-shadow(0 0 4px ${color})` : 'none' }}
      >
        <line
          x1={cx - size}
          y1={cy - size}
          x2={cx + size}
          y2={cy + size}
          stroke={color}
          strokeWidth={isHovered ? 4 : 3}
          strokeLinecap="round"
        />
        <line
          x1={cx - size}
          y1={cy + size}
          x2={cx + size}
          y2={cy - size}
          stroke={color}
          strokeWidth={isHovered ? 4 : 3}
          strokeLinecap="round"
        />
      </g>
    </g>
  )
}

export const ShotChartOverlay: React.FC<ShotChartOverlayProps> = ({
  shots,
  rosterSpots = [],
  gameData,
  showTooltips = true,
  className = '',
  onShotHover,
  onMarkerLeave,
  markerScale = 1,
  selectedShot = null,
}) => {
  const handleMouseEnter = (shot: ShotEvent, clientX: number, clientY: number, immediate: boolean) => {
    if (!showTooltips || !onShotHover) return
    onShotHover(shot, clientX, clientY, immediate)
  }

  const handleMouseLeave = (shot: ShotEvent) => {
    onMarkerLeave?.(shot)
    if (!onShotHover) return
    // Only trigger leave if this is the currently selected shot
    // This prevents other markers from closing the tooltip when mouse passes over them
    if (selectedShot?.eventId === shot.eventId) {
      onShotHover(null)
    }
  }

  // The scorebug's colors, so the chart and the score agree
  const colors = scorebugColors(gameData?.awayTeam?.abbrev, gameData?.homeTeam?.abbrev)

  return (
    <g className={className}>
      {/* Goals are drawn last, so later shots at the net cannot cover a star and its replay */}
      {[...shots].sort((a, b) => Number(a.result === 'goal') - Number(b.result === 'goal')).map((shot, idx) => {
        const { cx, cy } = transformCoordinates(shot.xCoord, shot.yCoord)
        const side: GoalSide = shot.teamId === gameData?.awayTeam?.id ? 'away' : 'home'
        const color = colors[side]
        const isSelected = selectedShot?.eventId === shot.eventId
        
        // Build detailed tooltip text
        let tooltip = ''
        if (showTooltips) {
          const playerName = shot.playerId 
            ? getPlayerName(shot.playerId, rosterSpots)
            : 'Unknown'
          const resultText = shot.result === 'goal' 
            ? '⭐ GOAL' 
            : shot.result === 'shot-on-goal'
            ? '🎯 Shot on Goal'
            : shot.result === 'missed-shot'
            ? '❌ Missed Shot'
            : '🛡️ Blocked Shot'
          
          const { cx: svgX, cy: svgY } = transformCoordinates(shot.xCoord, shot.yCoord)
          const timeInfo = formatGameTime(shot.period, shot.time, shot.timeRemaining)
          const timeDisplay = timeInfo.remaining 
            ? `${timeInfo.elapsed} (${timeInfo.remaining})`
            : timeInfo.elapsed
          
          tooltip = [
            resultText,
            `Player: ${playerName}`,
            `${formatPeriodLabel(shot.period)} - ${timeDisplay}`,
            `Shot Type: ${shot.shotType || 'Unknown'}`,
            `NHL Coords: (${shot.xCoord}, ${shot.yCoord})`,
            `SVG Coords: (${Math.round(svgX)}, ${Math.round(svgY)})`,
            `Event ID: ${shot.eventId}`
          ].join('\n')
        }

        // Render appropriate marker based on shot result
        const markerProps = {
          cx,
          cy,
          color,
          shot,
          tooltip,
          onMouseEnter: (e: React.MouseEvent | React.TouchEvent) => {
            // Get client coordinates from either mouse or touch event
            const clientX = 'clientX' in e ? e.clientX : e.touches[0]?.clientX || 0
            const clientY = 'clientY' in e ? e.clientY : e.touches[0]?.clientY || 0
            // A touch is a choice already. A mouse resting on the marker is waited out first
            handleMouseEnter(shot, clientX, clientY, !('clientX' in e))
          },
          onMouseLeave: (s: ShotEvent) => handleMouseLeave(s),
          scale: markerScale,
        }

        const marker = shot.result === 'goal' ? (
          <GoalMarker
            key={`shot-${shot.eventId}-${idx}`}
            {...markerProps}
            side={side}
          />
        ) : shot.result === 'shot-on-goal' ? (
          <ShotMarker
            key={`shot-${shot.eventId}-${idx}`}
            {...markerProps}
          />
        ) : (
          <MissedShotMarker
            key={`shot-${shot.eventId}-${idx}`}
            {...markerProps}
          />
        )

        // Wrap selected marker with highly visible ring indicator
        if (isSelected) {
          return (
            <g key={`shot-${shot.eventId}-${idx}`}>
              {/* Large semi-transparent background circle */}
              <circle
                data-export="skip"
                cx={cx}
                cy={cy}
                r={80}
                fill="rgba(255, 215, 0, 0.15)"
                stroke="none"
              />
              {/* Bright outer ring */}
              <circle
                data-export="skip"
                cx={cx}
                cy={cy}
                r={75}
                fill="none"
                stroke="#FFD700"
                strokeWidth={5}
                opacity={1}
              >
                <animate
                  attributeName="r"
                  values="75;85;75"
                  dur="1.5s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="1;0.4;1"
                  dur="1.5s"
                  repeatCount="indefinite"
                />
              </circle>
              {/* Solid inner ring */}
              <circle
                data-export="skip"
                cx={cx}
                cy={cy}
                r={70}
                fill="none"
                stroke="#FFD700"
                strokeWidth={4}
                opacity={0.9}
              />
              {marker}
            </g>
          )
        }

        return marker
      })}
    </g>
  )
}
