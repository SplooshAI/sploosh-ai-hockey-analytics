import { beforeEach, describe, expect, it } from 'vitest'
import { currentVisit, forgetCurrentVisit } from './visits'

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
const at = (time: number) => {
  forgetCurrentVisit()
  return currentVisit(time)
}

describe('visits kept in the browser', () => {
  beforeEach(() => window.localStorage.clear())

  it('starts as new, and a quick reload stays the same visit', () => {
    expect(at(0)).toEqual({ returning: false, sinceLast: 'first visit', count: 1 })
    expect(at(5 * MINUTE)).toEqual({ returning: false, sinceLast: 'first visit', count: 1 })
  })

  it.each([
    [60 * MINUTE, 'same day'],
    [3 * DAY, '1-6 days'],
    [10 * DAY, '7-29 days'],
    [90 * DAY, '30+ days'],
  ])('counts a return after %i ms as %s', (gap, sinceLast) => {
    at(0)
    expect(at(gap)).toEqual({ returning: true, sinceLast, count: 2 })
  })

  it('survives damaged storage', () => {
    window.localStorage.setItem('hockey-visits', 'not json')
    expect(at(0).returning).toBe(false)
  })
})
