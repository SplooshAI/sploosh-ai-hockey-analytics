// Where a popup goes so it covers as few of the markers beside the one being looked at as possible

/** How long the pointer must rest on a marker before its popup opens */
export const HOVER_OPEN_DELAY_MS = 300
/** The wait to switch markers once a popup is open, so moving along a row of them still feels quick */
export const HOVER_SWITCH_DELAY_MS = 120
/** How long a popup stays after the pointer leaves, so crossing the gap to it does not close it */
export const HOVER_CLOSE_DELAY_MS = 300

export interface Point {
  x: number
  y: number
}

interface Size {
  width: number
  height: number
}

export type Side = 'above' | 'below' | 'right' | 'left' | 'above-right' | 'above-left' | 'below-right' | 'below-left'

export interface Placement {
  side: Side
  /** The popup's top left corner, in the same pixels as the points */
  left: number
  top: number
  /** Markers the popup would sit over */
  covered: number
  /** What the spot costs: markers near the pointer count far more, since those are the ones to reach next */
  cost: number
}

interface Options {
  pointer: Point
  popup: Size
  viewport: Size
  /** Where the other markers are */
  markers: Point[]
  /** Space between the marker and the popup */
  gap?: number
  /** A marker's reach, so one at the edge of the popup counts as covered */
  markerRadius?: number
  margin?: number
  /** How far from the pointer a marker still counts as its neighbor */
  nearby?: number
}

const SIDES: Side[] = ['above', 'below', 'right', 'left', 'above-right', 'above-left', 'below-right', 'below-left']
const NEIGHBOR_WEIGHT = 10
const OWN_MARKER_WEIGHT = 1000

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)))

/**
 * Tries the popup around the pointer (above, below, either side and the four corners), keeps it on
 * screen, and takes the spot that costs least: sitting on the marker itself costs the most, then
 * sitting on a marker near it, then any other. A tie goes to the earlier spot in that order.
 */
export function placeTooltip({ pointer, popup, viewport, markers, gap = 18, markerRadius = 16, margin = 12, nearby = 150 }: Options): Placement {
  const maxLeft = viewport.width - popup.width - margin
  const maxTop = viewport.height - popup.height - margin
  const candidates = SIDES.map((side): Placement => {
    const toRight = side.endsWith('right') || side === 'right'
    const toLeft = side.endsWith('left') || side === 'left'
    const above = side.startsWith('above')
    const below = side.startsWith('below')
    const left = clamp(toRight ? pointer.x + gap : toLeft ? pointer.x - gap - popup.width : pointer.x - popup.width / 2, margin, maxLeft)
    const top = clamp(below ? pointer.y + gap : above ? pointer.y - gap - popup.height : pointer.y - popup.height / 2, margin, maxTop)
    const inside = (point: Point, reach: number) =>
      point.x > left - reach && point.x < left + popup.width + reach && point.y > top - reach && point.y < top + popup.height + reach
    const under = markers.filter((marker) => inside(marker, markerRadius))
    const near = under.filter((marker) => Math.hypot(marker.x - pointer.x, marker.y - pointer.y) <= nearby).length
    const own = inside(pointer, markerRadius)
    return {
      side,
      left,
      top,
      covered: under.length + (own ? 1 : 0),
      cost: under.length + near * NEIGHBOR_WEIGHT + (own ? OWN_MARKER_WEIGHT : 0),
    }
  })
  return candidates.reduce((best, next) => (next.cost < best.cost ? next : best))
}
