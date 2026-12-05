import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RIBBON_CLEAR_LEFT, X_TITLE } from './brand-ribbon'
import { GameCard, gameRinkSize } from './game-card'

const team = (abbrev: string) => ({ abbrev, logo: null, color: '#123456', score: 3, note: '30 SOG' })
const card = (props: Partial<Parameters<typeof GameCard>[0]> = {}) => renderToStaticMarkup(
  <GameCard away={team('SEA')} home={team('EDM')} status="Final" statusColor="#fff" running={false} pregame={false}
    shots={[{ x: -85, y: 0, side: 'away', goal: true }]} mascot={null} zamboni={null} {...props} />
)

describe('GameCard', () => {
  it('gives the rink most of the card, a little less under an event banner', () => {
    expect(gameRinkSize(false)).toEqual({ width: 918, height: 408 })
    expect(gameRinkSize(true).height).toBeLessThan(408)
  })

  it('shows the score, shots, legend, and name', () => {
    const html = card()
    for (const text of ['SEA', 'EDM', 'Final', '30 SOG', 'Goal', 'Sploosh.AI: Hockey Analytics']) expect(html).toContain(text)
  })

  it('keeps the bottom left clear for the title X lays over the card', () => {
    const html = card()
    expect(html).toContain(`left:${RIBBON_CLEAR_LEFT}px`)
    expect(html.indexOf('Goal')).toBeLessThan(html.indexOf('Sploosh.AI: Hockey Analytics'))
  })

  it('puts the name on the same line as the title X adds', () => {
    expect(card()).toContain(`bottom:${X_TITLE.bottom}px;height:${X_TITLE.height}px`)
  })

  it('leaves out scores and the legend before puck drop', () => {
    const html = card({ pregame: true, shots: [] })
    expect(html).not.toContain('>3<')
    expect(html).not.toContain('Goal')
  })
})
