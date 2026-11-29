import { describe, expect, it } from 'vitest'
import { keepGameDetails } from './keep-game-details'
import { formatVenueLocation } from './venue-location'
import type { NHLEdgeGame } from '@/lib/api/nhl-edge/types/nhl-edge'

const game = (extra: object) => ({ id: 1, venue: { default: 'T-Mobile Arena' }, ...extra }) as unknown as NHLEdgeGame

describe('keeping game details across a refresh', () => {
  it('keeps the city the scores feed leaves out, and takes the new score', () => {
    const merged = keepGameDetails(game({ gameState: 'LIVE' }), game({ gameState: 'PRE', venueLocation: { default: 'Paradise' } }))
    expect(merged).toMatchObject({ gameState: 'LIVE', venueLocation: { default: 'Paradise' } })
  })

  it('prefers a city the new data does send', () => {
    expect(keepGameDetails(game({ venueLocation: { default: 'Helsinki' } }), game({ venueLocation: { default: 'Old' } })).venueLocation?.default).toBe('Helsinki')
  })

  it('places Crypto.com Arena in California', () => {
    expect(formatVenueLocation('Crypto.com Arena', 'Los Angeles')).toBe('Los Angeles, CA')
  })
})
