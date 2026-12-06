import { describe, expect, it } from 'vitest'
import { replayPending } from './replay-pending'

const start = '2026-12-06T00:00:00Z'
const at = (hours: number) => Date.parse(start) + hours * 3600_000

describe('replayPending', () => {
  it('expects a video while the game is on', () => {
    expect(replayPending({ gameState: 'LIVE', startTimeUTC: start }, at(1))).toBe(true)
    expect(replayPending({ gameState: 'CRIT' }, at(2))).toBe(true)
  })

  it('still expects one for a day after, and then stops promising', () => {
    expect(replayPending({ gameState: 'OFF', startTimeUTC: start }, at(5))).toBe(true)
    expect(replayPending({ gameState: 'FINAL', startTimeUTC: start }, at(25))).toBe(false)
  })

  it('promises nothing for a game that has not started or has no time', () => {
    expect(replayPending({ gameState: 'FUT', startTimeUTC: start }, at(1))).toBe(false)
    expect(replayPending({ gameState: 'OFF' }, at(1))).toBe(false)
    expect(replayPending(undefined)).toBe(false)
  })
})
