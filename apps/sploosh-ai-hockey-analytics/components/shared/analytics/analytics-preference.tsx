'use client'

import { useSyncExternalStore } from 'react'
import { optedOut, setAnalyticsEnabled, subscribeToAnalyticsPreference } from '@/lib/analytics'
import { SwitchRow } from './switch-row'

export function AnalyticsPreference() {
  const isOff = useSyncExternalStore(subscribeToAnalyticsPreference, optedOut, () => null)

  return (
    <SwitchRow
      name="Analytics"
      label="All analytics"
      detail={isOff ? 'Off in this browser' : 'On in this browser'}
      checked={isOff === false}
      disabled={isOff === null}
      onChange={setAnalyticsEnabled}
    />
  )
}
