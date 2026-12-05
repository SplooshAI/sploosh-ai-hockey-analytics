import { RIBBON_DIVIDE, RIBBON_SHADE, ribbonLayout } from '@/lib/brand-ribbon'
import { SITE } from '@/lib/constants'

interface BrandRibbonProps {
  away: string
  home: string
  mascot: string | null
}

export const RIBBON_HEIGHT = 82
/** X lays the page title over the bottom left of a large card, so nothing is drawn left of this */
export const RIBBON_CLEAR_LEFT = 600
/** Where X's title sits on a 1200x630 card, measured on a desktop timeline, so the name can mirror it */
export const X_TITLE = { bottom: 30, height: 46, textInset: 47, fontSize: 30 }

/** The score bug's footer across the bottom of a 1200 wide share card */
export function BrandRibbon({ away, home, mascot }: BrandRibbonProps) {
  const { away: awayPoints, home: homePoints, divide, robot, gap } = ribbonLayout(1200, RIBBON_HEIGHT)
  const row = { display: 'flex', position: 'absolute' as const, bottom: X_TITLE.bottom, height: X_TITLE.height, alignItems: 'center' }

  return (
    <div style={{ display: 'flex', position: 'relative', width: 1200, height: RIBBON_HEIGHT, color: '#fff' }}>
      <svg width={1200} height={RIBBON_HEIGHT} viewBox={`0 0 1200 ${RIBBON_HEIGHT}`}>
        <polygon points={awayPoints} fill={away} />
        <polygon points={homePoints} fill={home} />
        <polygon points={divide} fill={RIBBON_DIVIDE} />
        <rect width={1200} height={RIBBON_HEIGHT} fill={RIBBON_SHADE} />
      </svg>
      <div style={{ ...row, left: RIBBON_CLEAR_LEFT, width: 1200 - RIBBON_CLEAR_LEFT, justifyContent: 'flex-end', paddingRight: X_TITLE.textInset, gap }}>
        {mascot && <img src={mascot} width={robot.width} height={robot.height} alt="" />}
        <span style={{ fontSize: X_TITLE.fontSize, fontWeight: 900, whiteSpace: 'nowrap' }}>{SITE.name}</span>
      </div>
    </div>
  )
}
