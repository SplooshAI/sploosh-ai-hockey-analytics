import { describe, expect, it } from 'vitest'
import { getViewShareUrl, readViewLink } from './view-link'

describe('view links', () => {
  it('round trips the filters', () => {
    const filters = { team: 'SEA', period: 2, show: ['goal', 'shot-on-goal'] }
    const url = getViewShareUrl(7, 'shot_chart', filters)
    expect(url).toBe('https://hockey-preview.sploosh.ai/?gameId=7&view=chart&team=SEA&period=2&show=goal,shot-on-goal')
    expect(readViewLink(new URL(url).search, 7, 'shot_chart')).toEqual(filters)
  })

  it('keeps an empty selection', () => {
    expect(readViewLink('?gameId=7&view=plays&show=', 7, 'timeline')).toEqual({ show: [] })
  })

  it('ignores another game, another section, and odd values', () => {
    expect(readViewLink('?gameId=8&view=chart', 7, 'shot_chart')).toBeNull()
    expect(readViewLink('?gameId=7&view=plays', 7, 'shot_chart')).toBeNull()
    expect(readViewLink('?gameId=7&view=chart&team=<b>&period=-1&show=goal,<script>', 7, 'shot_chart')).toEqual({ show: ['goal'] })
  })
})
