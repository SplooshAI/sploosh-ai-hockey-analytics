import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RINK_VIEWS } from '@/components/features/game-timeline/mini-rink'
import type { PlaySummary } from '@/lib/play-share'
import { zoomForDistance, NET_X } from '@/lib/utils/event-view'
import { PlayCard, rinkSize } from './play-card'

const team = { abbrev: 'SEA', logo: null, color: '#001628' }
const play = (spot: PlaySummary['spot'], type = 'goal'): PlaySummary => ({
  type, kind: 'Goal', side: 'away', team: 'SEA', title: 'Test Scorer', lines: [], tags: [],
  score: { away: 1, home: 0 }, sog: { away: 4, home: 2 }, period: '1st', clock: '11:00', spot, replay: false, headline: 'SEA goal by Test Scorer',
})
const render = (spot: PlaySummary['spot'], type?: string) =>
  renderToStaticMarkup(<PlayCard play={play(spot, type)} away={team} home={team} matchup="A vs B" details="Today" mascot={null} />)
const shotFrom = (feet: number) => ({ x: feet - NET_X, y: 0, distance: feet, zoom: zoomForDistance(feet) })

describe('play card rink', () => {
  it.each([
    [9, 'crease'], [10, 'net-front'], [19, 'net-front'], [20, 'zone'], [60, 'zone'], [61, 'full'],
  ] as const)('draws a goal from %i ft in the %s view with its distance and shot line', (feet, zoom) => {
    const html = render(shotFrom(feet))
    expect(html).toContain(`viewBox="${RINK_VIEWS[zoom].box}"`)
    expect(html).toContain(`${RINK_VIEWS[zoom].label} · ${feet} ft`)
    expect(html).toContain('stroke-dasharray')
    expect(html).toContain('<polygon')
  })

  it('marks other plays on the full rink with no distance, line, or star', () => {
    const html = render({ x: 10, y: 5, zoom: 'full' }, 'penalty')
    expect(html).toContain(`viewBox="${RINK_VIEWS.full.box}"`)
    expect(html).not.toContain(' ft<')
    expect(html).not.toContain('stroke-dasharray')
    // The footer has its own shapes, so look only above it
    expect(html.split('position:relative;width:1200px')[0]).not.toContain('<polygon points')
  })

  it.each(['left-end', 'neutral', 'right-end'] as const)('zooms a penalty to the %s view and names whose zone it is', (zoom) => {
    const html = render({ x: 0, y: 0, zoom, area: 'Neutral zone' }, 'penalty')
    expect(html).toContain(`viewBox="${RINK_VIEWS[zoom].box}"`)
    expect(html).toContain('SEA neutral zone')
    expect(html).not.toContain('stroke-dasharray')
  })

  it('draws no rink for a play with no location', () => {
    expect(render(undefined)).not.toContain('viewBox="-')
  })

  it('keeps every view inside the space beside the details', () => {
    for (const zoom of Object.keys(RINK_VIEWS) as (keyof typeof RINK_VIEWS)[]) {
      expect(rinkSize(zoom).width).toBeLessThanOrEqual(440)
      expect(rinkSize(zoom).height).toBeLessThanOrEqual(330)
    }
  })

  it('words the period like the game card and shows shots on goal', () => {
    const html = render(undefined, 'goal')
    expect(html).toContain('1st Period - 11:00')
    expect(html).toContain('4 SOG')
    expect(html).toContain('2 SOG')
  })

  it('keeps the matchup and date, and closes with the brand footer', () => {
    const html = render(undefined)
    for (const text of ['A vs B', 'Today', 'Sploosh.AI: Hockey Analytics']) expect(html).toContain(text)
    expect(html.indexOf('A vs B')).toBeLessThan(html.indexOf('Sploosh.AI: Hockey Analytics'))
  })
})
