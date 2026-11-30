import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, fetchNHLEdge } from './client'
import { clearNHLCache, fetchSharedNHLEdge, LIVE_TTL_MS, MAX_ENTRIES, SETTLED_TTL_MS } from './shared'

vi.mock('./client', async (original) => ({ ...(await original<typeof import('./client')>()), fetchNHLEdge: vi.fn() }))
const nhl = vi.mocked(fetchNHLEdge)

describe('shared NHL answers', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    clearNHLCache()
    nhl.mockReset()
  })
  afterEach(() => vi.useRealTimers())

  it('asks once for visitors who arrive together or soon after', async () => {
    nhl.mockResolvedValue({ gameState: 'LIVE' })
    await Promise.all([fetchSharedNHLEdge('/a'), fetchSharedNHLEdge('/a')])
    await fetchSharedNHLEdge('/a')
    expect(nhl).toHaveBeenCalledTimes(1)
  })

  it('asks again about a live game after a few seconds, and about a finished one after an hour', async () => {
    nhl.mockImplementation(async (endpoint) => ({ gameState: endpoint === '/done' ? 'OFF' : 'LIVE' }) as never)
    await fetchSharedNHLEdge('/live')
    await fetchSharedNHLEdge('/done')
    vi.advanceTimersByTime(LIVE_TTL_MS + 1)
    await fetchSharedNHLEdge('/live')
    await fetchSharedNHLEdge('/done')
    expect(nhl).toHaveBeenCalledTimes(3)
    vi.advanceTimersByTime(SETTLED_TTL_MS)
    await fetchSharedNHLEdge('/done')
    expect(nhl).toHaveBeenCalledTimes(4)
  })

  it('serves the older answer when the NHL asks us to slow down', async () => {
    nhl.mockResolvedValueOnce({ gameState: 'LIVE', score: 1 }).mockRejectedValueOnce(new ApiError('slow down', 429))
    await fetchSharedNHLEdge('/a')
    vi.advanceTimersByTime(LIVE_TTL_MS + 1)
    await expect(fetchSharedNHLEdge('/a')).resolves.toMatchObject({ score: 1 })
  })

  it('passes other failures on and does not keep them', async () => {
    nhl.mockRejectedValueOnce(new ApiError('slow down', 429)).mockResolvedValueOnce({ ok: true })
    await expect(fetchSharedNHLEdge('/a')).rejects.toThrow('slow down')
    await expect(fetchSharedNHLEdge('/a')).resolves.toEqual({ ok: true })
  })

  it('keeps a limited number of answers', async () => {
    nhl.mockResolvedValue({})
    for (let i = 0; i <= MAX_ENTRIES; i++) await fetchSharedNHLEdge(`/${i}`)
    await fetchSharedNHLEdge('/0')
    expect(nhl).toHaveBeenCalledTimes(MAX_ENTRIES + 2)
  })
})
