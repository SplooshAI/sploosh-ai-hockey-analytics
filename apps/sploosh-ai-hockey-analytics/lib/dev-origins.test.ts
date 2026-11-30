import { describe, expect, it } from 'vitest'
import { parseDevOrigins } from './dev-origins'

describe('parseDevOrigins', () => {
  it('allows nothing extra when unset or empty', () => {
    expect(parseDevOrigins(undefined)).toEqual([])
    expect(parseDevOrigins('')).toEqual([])
  })

  it('splits a comma-separated list and ignores spaces and blanks', () => {
    expect(parseDevOrigins(' 192.168.0.10, my-mac.local ,')).toEqual(['192.168.0.10', 'my-mac.local'])
  })
})
