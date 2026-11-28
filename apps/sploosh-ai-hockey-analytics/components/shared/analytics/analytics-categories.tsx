'use client'

import { useSyncExternalStore } from 'react'
import {
  analyticsCategories,
  categoriesOff,
  optedOut,
  setCategoryEnabled,
  subscribeToAnalyticsPreference,
} from '@/lib/analytics'
import { SwitchRow } from './switch-row'

/** One switch per kind of analytics. They only matter while analytics as a whole is on */
export function AnalyticsCategories() {
  const off = useSyncExternalStore(subscribeToAnalyticsPreference, categoriesOff, () => '').split(',')
  const allOff = useSyncExternalStore(subscribeToAnalyticsPreference, optedOut, () => false)

  return (
    <ul className="!list-none space-y-1 !pl-0">
      {analyticsCategories.map(({ id, label, detail }) => (
        <li key={id}>
          <SwitchRow
            name={label}
            label={label}
            detail={detail}
            checked={!allOff && !off.includes(id)}
            disabled={allOff}
            onChange={(enabled) => setCategoryEnabled(id, enabled)}
          />
        </li>
      ))}
    </ul>
  )
}
