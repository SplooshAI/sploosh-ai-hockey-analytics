// Remembers, in this browser only, whether it has been here before. No identifier is made or sent:
// analytics hears just "new" or "returning" and roughly how long it has been.

const KEY = 'hockey-visits'
/** Loading again within this time is the same visit */
const SAME_VISIT_MS = 30 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export type SinceLast = 'first visit' | 'same day' | '1-6 days' | '7-29 days' | '30+ days'

export interface Visit {
  returning: boolean
  sinceLast: SinceLast
  count: number
}

interface Stored {
  first: number
  last: number
  count: number
  sinceLast: SinceLast
}

function bucket(ms: number): SinceLast {
  const days = Math.floor(ms / DAY_MS)
  if (days < 1) return 'same day'
  if (days < 7) return '1-6 days'
  return days < 30 ? '7-29 days' : '30+ days'
}

function read(): Stored | null {
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Stored | null
    return value && Number.isFinite(value.last) && Number.isFinite(value.count) ? value : null
  } catch {
    return null
  }
}

let current: Visit | undefined

/** This page load's visit, counted once */
export function currentVisit(now = Date.now()): Visit {
  if (current) return current
  const before = read()
  const continuing = before !== null && now - before.last < SAME_VISIT_MS
  const count = before ? before.count + (continuing ? 0 : 1) : 1
  const sinceLast: SinceLast = !before ? 'first visit' : continuing ? before.sinceLast : bucket(now - before.last)
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ first: before?.first ?? now, last: now, count, sinceLast }))
  } catch {
    // Without storage every visit looks like the first
  }
  current = { returning: count > 1, sinceLast, count }
  return current
}

export function forgetCurrentVisit() {
  current = undefined
}
