import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearGameDetails, DETAILS_TTL_MS, withGameDetails } from './game-details'
import { fetchSharedNHLEdge } from './shared'

vi.mock('./shared', () => ({ fetchSharedNHLEdge: vi.fn() }))
const nhl = vi.mocked(fetchSharedNHLEdge)
const landing = { specialEvent: { name: { default: 'Global Series' } }, venueLocation: { default: 'Helsinki' }, awayTeam: { score: 9 } }

describe('fixed game details', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    clearGameDetails()
    nhl.mockReset()
    nhl.mockResolvedValue(landing as never)
  })
  afterEach(() => vi.useRealTimers())

  it('adds only the event and city, and asks once for hours', async () => {
    const [game] = await withGameDetails([{ id: 1, score: 2 }])
    expect(game).toEqual({ id: 1, score: 2, specialEvent: landing.specialEvent, venueLocation: landing.venueLocation })
    vi.advanceTimersByTime(DETAILS_TTL_MS - 1)
    await withGameDetails([{ id: 1 }])
    expect(nhl).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(2)
    await withGameDetails([{ id: 1 }])
    expect(nhl).toHaveBeenCalledTimes(2)
  })

  it('passes a game on unchanged when its details fail, and tries again next time', async () => {
    nhl.mockRejectedValueOnce(new Error('429'))
    expect(await withGameDetails([{ id: 1 }])).toEqual([{ id: 1 }])
    expect((await withGameDetails([{ id: 1 }]))[0]).toHaveProperty('venueLocation')
  })
})
