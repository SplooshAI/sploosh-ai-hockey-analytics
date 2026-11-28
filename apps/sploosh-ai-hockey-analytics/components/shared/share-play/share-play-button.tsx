'use client'

import { useEffect, useState } from 'react'
import { Share2 } from 'lucide-react'
import { capturePlayEvent, type PlayRef } from '@/lib/analytics'
import { getPlayShareUrl } from '@/lib/share-url'

export function SharePlayButton({ play, title, className = '' }: { play: PlayRef; title: string; className?: string }) {
  const [status, setStatus] = useState<'copied' | 'failed' | null>(null)

  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(null), 2000)
    return () => clearTimeout(timer)
  }, [status])

  const share = async () => {
    // A goal with a clip is shared to play straight away
    const replay = ((play.game.plays ?? []) as { eventId: number; typeDescKey?: string; details?: { highlightClip?: number } }[]).some(
      (p) => p.eventId === play.eventId && p.typeDescKey === 'goal' && Boolean(p.details?.highlightClip),
    )
    const url = getPlayShareUrl(play.game.id, play.eventId, replay)
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        capturePlayEvent('play_shared', play, { method: 'share_sheet', replay })
      } else {
        await navigator.clipboard.writeText(url)
        setStatus('copied')
        capturePlayEvent('play_shared', play, { method: 'copied', replay })
      }
    } catch (error) {
      // Closing the share sheet is not a failure
      if ((error as Error)?.name !== 'AbortError') setStatus('failed')
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label={`Share ${title}`}
      className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-current px-4 text-sm font-bold ${className}`}
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
      <span aria-live="polite">{status === 'copied' ? 'Link copied' : status === 'failed' ? 'Could not copy' : 'Share'}</span>
    </button>
  )
}
