import { RIBBON_DIVIDE, RIBBON_SHADE, ribbonLayout } from '@/lib/brand-ribbon'
import { SITE } from '@/lib/constants'

interface BrandRibbonProps {
  away: string
  home: string
  mascot: string | null
  /** Extras at either end, such as a shot legend */
  left?: React.ReactNode
  right?: React.ReactNode
}

export const RIBBON_HEIGHT = 82

/** The score bug's footer across the bottom of a 1200 wide share card */
export function BrandRibbon({ away, home, mascot, left, right }: BrandRibbonProps) {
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
      <div style={{ ...row, left: 0, width: 1200, justifyContent: 'center', gap }}>
        {mascot && <img src={mascot} width={robot.width} height={robot.height} alt="" />}
        <span style={{ fontSize, fontWeight: 900, whiteSpace: 'nowrap' }}>{SITE.name}</span>
      </div>
      {left && <div style={{ ...row, left: 32 }}>{left}</div>}
      {right && <div style={{ ...row, right: 32 }}>{right}</div>}
    </div>
  )
}
