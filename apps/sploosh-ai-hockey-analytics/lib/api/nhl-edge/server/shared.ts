import { ApiError, fetchNHLEdge } from './client'

/**
 * The NHL limits how often this server may ask, and every visitor shares that limit. Answers are kept
 * here briefly, so visitors looking at the same thing share one request.
 */
export const LIVE_TTL_MS = 10_000
export const SETTLED_TTL_MS = 3_600_000
/** A game's play-by-play is a few hundred KB, and the VM is small */
export const MAX_ENTRIES = 150

const entries = new Map<string, { data: unknown; expires: number }>()
const pending = new Map<string, Promise<unknown>>()

/** A finished game, its standings and a season's totals hardly change. Anything else may at any moment */
export function ttlFor(endpoint: string, data: unknown): number {
  if (endpoint.startsWith('/standings/') || endpoint.startsWith('/club-stats/')) return SETTLED_TTL_MS
  const state = (data as { gameState?: string } | null)?.gameState
  return state === 'OFF' || state === 'FINAL' ? SETTLED_TTL_MS : LIVE_TTL_MS
}

export function clearNHLCache() {
  entries.clear()
  pending.clear()
}

export function fetchSharedNHLEdge<T>(endpoint: string): Promise<T> {
  const kept = entries.get(endpoint)
  if (kept && kept.expires > Date.now()) return Promise.resolve(kept.data as T)
  const asking = pending.get(endpoint)
  if (asking) return asking as Promise<T>

  const request = fetchNHLEdge<T>(endpoint)
    .then((data) => {
      entries.delete(endpoint)
      entries.set(endpoint, { data, expires: Date.now() + ttlFor(endpoint, data) })
      while (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value as string)
      return data
    })
    .catch((error) => {
      // Asked to slow down: an older answer is better than none
      if (kept && error instanceof ApiError && error.status === 429) return kept.data as T
      throw error
    })
    .finally(() => pending.delete(endpoint))
  pending.set(endpoint, request)
  return request
}
