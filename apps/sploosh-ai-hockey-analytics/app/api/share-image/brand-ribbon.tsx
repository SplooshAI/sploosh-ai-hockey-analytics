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

/** The score bug's footer across the bottom of a 1200 wide share card */
export function BrandRibbon({ away, home, mascot }: BrandRibbonProps) {
  const { away: awayPoints, home: homePoints, divide, fontSize, robot, gap } = ribbonLayout(1200, RIBBON_HEIGHT)
  const row = { display: 'flex', position: 'absolute' as const, top: 0, height: RIBBON_HEIGHT, alignItems: 'center' }

  return (
    <div style={{ display: 'flex', position: 'relative', width: 1200, height: RIBBON_HEIGHT, color: '#fff' }}>
      <svg width={1200} height={RIBBON_HEIGHT} viewBox={`0 0 1200 ${RIBBON_HEIGHT}`}>
        <polygon points={awayPoints} fill={away} />
        <polygon points={homePoints} fill={home} />
        <polygon points={divide} fill={RIBBON_DIVIDE} />
        <rect width={1200} height={RIBBON_HEIGHT} fill={RIBBON_SHADE} />
      </svg>
      <div style={{ ...row, left: RIBBON_CLEAR_LEFT, width: 1200 - RIBBON_CLEAR_LEFT, justifyContent: 'flex-end', paddingRight: 32, gap }}>
        {mascot && <img src={mascot} width={robot.width} height={robot.height} alt="" />}
        <span style={{ fontSize, fontWeight: 900, whiteSpace: 'nowrap' }}>{SITE.name}</span>
      </div>
    </div>
  )
}
