/**
 * The footer under the main score bug, as numbers, so share cards and shot chart exports draw the same one:
 * both team colors with the slanted white divide, dimmed, and the robot beside the name in the middle.
 */
export const RIBBON_SHADE = 'rgba(0,0,0,0.75)'
export const RIBBON_DIVIDE = '#f8fafc'
export const RIBBON_ROBOT = '/sploosh.ai/sploosh-ai-character-transparent.png'

export function ribbonLayout(width: number, height: number) {
  const middle = width / 2
  // The divide leans 25 degrees, as on the page
  const lean = (height / 2) * Math.tan((25 * Math.PI) / 180)
  const half = height * 0.055
  const top = middle + lean
  const bottom = middle - lean
  const point = (x: number, y: number) => `${Math.round(x * 10) / 10},${y}`
  return {
    away: [point(0, 0), point(top, 0), point(bottom, height), point(0, height)].join(' '),
    home: [point(top, 0), point(width, 0), point(width, height), point(bottom, height)].join(' '),
    divide: [point(top - half, 0), point(top + half, 0), point(bottom + half, height), point(bottom - half, height)].join(' '),
    fontSize: Math.round(height * 0.34),
    robot: { width: Math.round(height * 0.6), height: Math.round(height * 0.54) },
    gap: Math.round(height * 0.18),
  }
}
