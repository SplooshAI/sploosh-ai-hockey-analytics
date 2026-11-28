'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { capturePageview, entryKind, setAnalyticsEnabled } from '@/lib/analytics'

export function AnalyticsPageview() {
  const pathname = usePathname()
  const params = useSearchParams()
  const lastPath = useRef<string | null>(null)

  useEffect(() => {
    const choice = params.get('analytics')
    if (choice === 'off' || choice === 'on') setAnalyticsEnabled(choice === 'on')
    // Picking a game rewrites the query string, so one view per path
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    capturePageview(pathname, entryKind(params), params.has('tz'))
  }, [pathname, params])

  return null
}
