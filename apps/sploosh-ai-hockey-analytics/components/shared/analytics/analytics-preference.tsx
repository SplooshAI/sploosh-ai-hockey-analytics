'use client'

import { useSyncExternalStore } from 'react'
import { optedOut, setAnalyticsEnabled, subscribeToAnalyticsPreference } from '@/lib/analytics'

export function AnalyticsPreference() {
  const isOff = useSyncExternalStore(subscribeToAnalyticsPreference, optedOut, () => null)

  return (
    <button
      type="button"
      role="switch"
      aria-label="Analytics"
      aria-checked={isOff === false}
      disabled={isOff === null}
      onClick={() => setAnalyticsEnabled(isOff === true)}
      className="inline-flex min-h-11 items-center rounded-md border px-4 font-medium hover:bg-secondary/50"
    >
      {isOff === null ? 'Analytics preference' : isOff ? 'Analytics off' : 'Analytics on'}
    </button>
  )
}
