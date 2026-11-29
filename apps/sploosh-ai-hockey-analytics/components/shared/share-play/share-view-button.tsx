'use client'

import { useEffect, useState } from 'react'
import { Share2 } from 'lucide-react'
import { captureViewShared } from '@/lib/analytics'
import { getViewShareUrl, type ViewFilters, type ViewSurface } from '@/lib/view-link'

interface ShareViewButtonProps {
  game: Parameters<typeof captureViewShared>[0]
  surface: ViewSurface
  filters: () => ViewFilters
  /** Visible text, for places where "Share view" is too long */
  label?: string
  className?: string
}

/** Shares the section as filtered right now */
export function ShareViewButton({ game, surface, filters, label = 'Share view', className = '' }: ShareViewButtonProps) {
  const [status, setStatus] = useState<'copied' | 'failed' | null>(null)

  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(null), 2000)
    return () => clearTimeout(timer)
  }, [status])

  const share = async () => {
    const url = getViewShareUrl(game.id, surface, filters())
    const title = `${game.awayTeam.abbrev} vs ${game.homeTeam.abbrev} ${surface === 'shot_chart' ? 'shot chart' : 'play-by-play'}`
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        captureViewShared(game, surface, 'share_sheet')
      } else {
        await navigator.clipboard.writeText(url)
        setStatus('copied')
        captureViewShared(game, surface, 'copied')
      }
    } catch (error) {
      if ((error as Error)?.name !== 'AbortError') setStatus('failed')
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className={`inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-border px-4 text-sm font-medium hover:bg-muted ${className}`}
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
      <span aria-live="polite">{status === 'copied' ? 'Link copied' : status === 'failed' ? 'Could not copy' : label}</span>
    </button>
  )
}
