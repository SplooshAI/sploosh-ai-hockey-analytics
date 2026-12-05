import { goalStarStyle } from '@/lib/utils/goal-star'
import { getGoalStarPoints } from '@/lib/utils/shot-chart-utils'
import { RIBBON_DIVIDE, RIBBON_ROBOT, RIBBON_SHADE, ribbonLayout } from '@/lib/brand-ribbon'
import { SITE } from '@/lib/constants'

export type ExportFormat = 'svg' | 'png' | 'jpg'

export type ScorebugSize = 'small' | 'large'

export interface ExportOptions {
  size: ScorebugSize
  legend: boolean
  stats: boolean
}

export interface LegendTeam {
  abbrev: string
  color: string
}

export interface StatsTeam {
  name: string
  logo?: string
  goals: number
  shotsOnGoal: number
  missedShots: number
  blockedShots: number
  totalShots: number
}

export interface ScorebugTeam {
  abbrev: string
  color: string
  score: number
  note?: string
  logo?: string
}

export interface ExportScorebug {
  away: ScorebugTeam
  home: ScorebugTeam
  period: string
  clock?: string
}

const SVG_NS = 'http://www.w3.org/2000/svg'
// The rink's viewBox; the export adds room above it for the scorebug
const VIEW = { x: -75, y: -75, width: 2550, height: 1170 }
// How much each scorebug is scaled, and the room it takes above the rink
const SCOREBUGS = { small: { scale: 0.75, room: 170 }, large: { scale: 1.65, room: 340 } }
const BUG = { side: 520, middle: 360, height: 170 }
const LEGEND_HEIGHT = 130
const STATS_HEIGHT = 600
// The same proportion of the width as on a share card
export const RIBBON_HEIGHT = 174

function text(content: string, x: number, y: number, size: number, extra: Record<string, string> = {}) {
  const el = document.createElementNS(SVG_NS, 'text')
  el.textContent = content
  const attributes = { x: String(x), y: String(y), 'font-size': String(size), 'font-family': 'Arial, sans-serif', fill: '#111111', ...extra }
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value)
  return el
}

function shape(tag: 'rect' | 'circle' | 'image' | 'line' | 'polygon', attributes: Record<string, string | number>) {
  const el = document.createElementNS(SVG_NS, tag)
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, String(value))
  return el
}

// The score bug's footer, closing every export
function ribbon(away: string, home: string, top: number) {
  const { away: awayPoints, home: homePoints, divide, fontSize, robot, gap } = ribbonLayout(VIEW.width, RIBBON_HEIGHT)
  const group = document.createElementNS(SVG_NS, 'g')
  group.setAttribute('data-export', 'brand')
  group.setAttribute('transform', `translate(${VIEW.x} ${top})`)
  group.appendChild(shape('polygon', { points: awayPoints, fill: away }))
  group.appendChild(shape('polygon', { points: homePoints, fill: home }))
  group.appendChild(shape('polygon', { points: divide, fill: RIBBON_DIVIDE }))
  group.appendChild(shape('rect', { x: 0, y: 0, width: VIEW.width, height: RIBBON_HEIGHT, fill: RIBBON_SHADE }))
  // The name is held to a set width, so the pair stays centered whatever font the viewer has
  const nameWidth = Math.round(SITE.name.length * fontSize * 0.56)
  const left = (VIEW.width - (robot.width + gap + nameWidth)) / 2
  group.appendChild(shape('image', { href: RIBBON_ROBOT, x: left, y: (RIBBON_HEIGHT - robot.height) / 2, width: robot.width, height: robot.height }))
  group.appendChild(
    text(SITE.name, left + robot.width + gap, RIBBON_HEIGHT / 2 + fontSize * 0.35, fontSize, {
      fill: '#FFFFFF',
      'font-weight': 'bold',
      textLength: String(nameWidth),
      lengthAdjust: 'spacingAndGlyphs',
    }),
  )
  return group
}

/** Points an NHL logo at this site, which can hand its contents to the saved file */
export function exportLogoUrl(logo: string | undefined) {
  if (!logo?.startsWith('https://assets.nhle.com/logos/')) return undefined
  return `/api/team-logo?path=${encodeURIComponent(new URL(logo).pathname)}`
}

// Drawn like the compact scorebug on the page: away, period and clock, home
function scorebug({ away, home, period, clock }: ExportScorebug, size: ScorebugSize) {
  const { side, middle, height } = BUG
  const { scale, room } = SCOREBUGS[size]
  const left = 0
  const top = 0
  const center = left + side + middle / 2
  const group = document.createElementNS(SVG_NS, 'g')
  group.setAttribute('data-export', 'scorebug')
  const x = VIEW.x + (VIEW.width - (side * 2 + middle) * scale) / 2
  const y = VIEW.y - room + (room - height * scale) / 2
  group.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`)

  const white = { fill: '#FFFFFF', 'text-anchor': 'middle', 'font-weight': 'bold' }
  const drawSide = (team: ScorebugTeam, x: number, mirrored: boolean) => {
    // Offsets are measured from the outer edge, so the home side mirrors the away side
    const at = (offset: number) => (mirrored ? x + side - offset : x + offset)
    group.appendChild(shape('rect', { x, y: top, width: side, height, fill: team.color }))
    group.appendChild(shape('circle', { cx: at(95), cy: top + height / 2, r: 62, fill: '#FFFFFF' }))
    const href = exportLogoUrl(team.logo)
    if (href) group.appendChild(shape('image', { href, x: at(95) - 52, y: top + height / 2 - 52, width: 104, height: 104 }))
    group.appendChild(text(team.abbrev, at(270), top + (team.note ? 80 : 108), 66, white))
    if (team.note) group.appendChild(text(team.note, at(270), top + 138, 44, white))
    group.appendChild(text(String(team.score), at(440), top + 122, 108, white))
  }
  drawSide(away, left, false)
  drawSide(home, left + side + middle, true)

  group.appendChild(shape('rect', { x: left + side, y: top, width: middle, height, fill: '#020617' }))
  group.appendChild(text(period.toUpperCase(), center, top + (clock ? 68 : 102), 44, { ...white, fill: '#BAE6FD' }))
  if (clock) group.appendChild(text(clock, center, top + 138, 70, white))
  return group
}

// The page's marker key, one group per team
function legend(teams: LegendTeam[], top: number) {
  const group = document.createElementNS(SVG_NS, 'g')
  group.setAttribute('data-export', 'legend')
  const y = top + LEGEND_HEIGHT / 2
  teams.forEach(({ abbrev, color }, index) => {
    const x = VIEW.x + 90 + index * (VIEW.width / 2)
    const label = (content: string, at: number) => group.appendChild(text(content, x + at, y + 18, 52))
    group.appendChild(text(`${abbrev}:`, x, y + 18, 52, { 'font-weight': 'bold', fill: '#64748B' }))
    // Teams are listed away first
    const star = goalStarStyle(index ? 'home' : 'away', color, 30)
    const points = getGoalStarPoints(x + 220, y, 30)
    group.appendChild(shape('polygon', { points, fill: 'none', stroke: star.edge, 'stroke-width': star.edgeWidth, 'stroke-linejoin': 'round' }))
    group.appendChild(shape('polygon', { points, fill: star.fill, stroke: star.trim, 'stroke-width': star.trimWidth, 'stroke-linejoin': 'round' }))
    label('Goal', 265)
    group.appendChild(shape('circle', { cx: x + 480, cy: y, r: 24, fill: color }))
    label('Shot', 520)
    for (const [y1, y2] of [[-22, 22], [22, -22]]) {
      group.appendChild(shape('line', { x1: x + 718, y1: y + y1, x2: x + 762, y2: y + y2, stroke: color, 'stroke-width': 9, 'stroke-linecap': 'round' }))
    }
    label('Miss/Block', 785)
  })
  return group
}

// The two cards under the chart on the page
function statsCards(teams: StatsTeam[], top: number) {
  const group = document.createElementNS(SVG_NS, 'g')
  group.setAttribute('data-export', 'stats')
  const gap = 50
  const width = (VIEW.width - gap * 3) / 2
  teams.forEach((team, index) => {
    const x = VIEW.x + gap + index * (width + gap)
    const left = x + 50
    const right = x + width - 50
    group.appendChild(shape('rect', { x, y: top + 20, width, height: STATS_HEIGHT - 60, rx: 24, fill: '#F8FAFC' }))
    const href = exportLogoUrl(team.logo)
    if (href) group.appendChild(shape('image', { href, x: left, y: top + 55, width: 90, height: 90 }))
    group.appendChild(text(team.name, left + (href ? 120 : 0), top + 122, 62, { 'font-weight': 'bold' }))
    const rows: [string, number, number][] = [
      ['Goals', team.goals, 230],
      ['Shots on Goal', team.shotsOnGoal, 305],
      ['Missed Shots', team.missedShots, 400],
      ['Blocked Shots', team.blockedShots, 475],
      ['Total Shots', team.totalShots, 550],
    ]
    for (const [label, value, y] of rows) {
      group.appendChild(text(label, left, top + y - 20, 52))
      group.appendChild(
        text(String(value), right, top + y - 20, 52, { 'text-anchor': 'end', 'font-weight': 'bold', fill: label === 'Goals' ? '#16A34A' : '#111111' }),
      )
    }
    group.appendChild(shape('line', { x1: left, y1: top + 325, x2: right, y2: top + 325, stroke: '#E2E8F0', 'stroke-width': 4 }))
  })
  return group
}

/** One standalone SVG of the rink plus the markers on screen, without hover and tap helpers */
export function buildShotChartSvg(
  rink: SVGSVGElement,
  overlay: SVGSVGElement,
  bug: ExportScorebug,
  size: ScorebugSize = 'small',
  extras: { legend?: LegendTeam[]; stats?: StatsTeam[] } = {},
): SVGSVGElement {
  const svg = rink.cloneNode(true) as SVGSVGElement
  const { room } = SCOREBUGS[size]
  const height = VIEW.height + room + (extras.legend ? LEGEND_HEIGHT : 0) + (extras.stats ? STATS_HEIGHT : 0) + RIBBON_HEIGHT
  const top = VIEW.y - room
  svg.removeAttribute('class')
  svg.setAttribute('viewBox', `${VIEW.x} ${top} ${VIEW.width} ${height}`)
  svg.setAttribute('width', String(VIEW.width))
  svg.setAttribute('height', String(height))

  const background = document.createElementNS(SVG_NS, 'rect')
  for (const [name, value] of Object.entries({ x: VIEW.x, y: top, width: VIEW.width, height, fill: '#FFFFFF' })) {
    background.setAttribute(name, String(value))
  }
  svg.prepend(background)

  const markers = document.createElementNS(SVG_NS, 'g')
  for (const child of Array.from(overlay.children)) markers.appendChild(child.cloneNode(true))
  markers.querySelectorAll('[data-export="skip"], title').forEach((el) => el.remove())
  svg.appendChild(markers)
  svg.appendChild(scorebug(bug, size))
  let below = VIEW.y + VIEW.height
  if (extras.legend) {
    svg.appendChild(legend(extras.legend, below))
    below += LEGEND_HEIGHT
  }
  if (extras.stats) svg.appendChild(statsCards(extras.stats, below))
  svg.appendChild(ribbon(bug.away.color, bug.home.color, top + height - RIBBON_HEIGHT))

  return svg
}

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

// A saved file cannot reach this site's images, so they travel inside it
async function embedImages(svg: SVGSVGElement) {
  await Promise.all(
    Array.from(svg.querySelectorAll('image')).map(async (image) => {
      const href = image.getAttribute('href') ?? image.getAttribute('xlink:href')
      if (!href || href.startsWith('data:')) return
      try {
        const response = await fetch(href)
        if (!response.ok) throw new Error(`${response.status}`)
        image.removeAttribute('xlink:href')
        image.setAttribute('href', await dataUrl(await response.blob()))
      } catch {
        image.remove()
      }
    }),
  )
}

async function rasterize(source: Blob, width: number, height: number, type: string): Promise<Blob> {
  const url = URL.createObjectURL(source)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    // Safari can report an SVG ready before the logos inside it have painted
    await new Promise((resolve) => setTimeout(resolve, 300))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas is not available')
    context.drawImage(image, 0, 0, width, height)
    return await new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not create the image'))), type, 0.92),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function exportFileName(gameDate: string, away: string, home: string, format: ExportFormat) {
  return `${gameDate}-${away}-at-${home}-shot-chart.${format}`
}

/** The finished SVG file, used for the preview and as the source of every download */
export async function renderShotChart(svg: SVGSVGElement): Promise<Blob> {
  await embedImages(svg)
  return new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml;charset=utf-8' })
}

/** How a finished export left the app. A share sheet closed without choosing anything saves nothing */
export type ExportOutcome = 'share_sheet' | 'download' | 'cancelled'

/**
 * Phones and tablets get the file itself in the share sheet, to save or send. A download link there
 * leaves a temporary `blob:` address, which is useless to anyone it is shared with.
 */
async function shareFile(blob: Blob, fileName: string): Promise<ExportOutcome | null> {
  if (!window.matchMedia?.('(pointer: coarse)').matches) return null
  const files = [new File([blob], fileName, { type: blob.type.split(';')[0] })]
  if (!navigator.canShare?.({ files })) return null
  try {
    await navigator.share({ files })
    return 'share_sheet'
  } catch (error) {
    // Anything but closing the sheet, such as the browser refusing to open it, falls back to a download
    return (error as Error).name === 'AbortError' ? 'cancelled' : null
  }
}

export async function downloadShotChart(source: Blob, fileName: string, format: ExportFormat): Promise<ExportOutcome> {
  const [, , width, height] = new DOMParser()
    .parseFromString(await source.text(), 'image/svg+xml')
    .documentElement.getAttribute('viewBox')!
    .split(' ')
    .map(Number)
  const blob = format === 'svg' ? source : await rasterize(source, width, height, format === 'png' ? 'image/png' : 'image/jpeg')
  const shared = await shareFile(blob, fileName)
  if (shared) return shared
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'download'
}
