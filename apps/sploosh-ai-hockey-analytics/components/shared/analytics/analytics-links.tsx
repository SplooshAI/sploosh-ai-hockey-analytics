'use client'

import { useEffect } from 'react'
import { captureLink } from '@/lib/analytics'

/** One listener for every link, so a new link is covered without more code. */
export function AnalyticsLinks() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      // Left and middle clicks open a link, a right click only opens the menu
      if (event.button > 1) return
      const link = (event.target as Element | null)?.closest?.('a[href]')
      if (link) captureLink((link as HTMLAnchorElement).href, link.closest('figure[data-variant]') !== null)
    }
    document.addEventListener('click', onClick, true)
    document.addEventListener('auxclick', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('auxclick', onClick, true)
    }
  }, [])

  return null
}
