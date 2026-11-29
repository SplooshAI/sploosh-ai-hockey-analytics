'use client'

import { useRef } from 'react'
import { capturePromoVideo, type PromoPlace } from '@/lib/analytics'
import { PROMO_POSTER, PROMO_VIDEO } from '@/lib/whats-new'

/** The one minute tour, sized so the whole picture fits on screen. Only the poster loads before play */
export function PromoVideo({ place, autoPlay = false }: { place: PromoPlace; autoPlay?: boolean }) {
  const sent = useRef<Set<string>>(new Set())
  if (!PROMO_VIDEO) return null

  // Once each per visit to the page, however often it is paused or replayed
  const once = (action: 'played' | 'finished') => {
    if (sent.current.has(action)) return
    sent.current.add(action)
    capturePromoVideo(action, place)
  }

  return (
    <video
      controls
      playsInline
      autoPlay={autoPlay}
      muted
      preload="none"
      poster={PROMO_POSTER}
      src={PROMO_VIDEO}
      aria-label="A one minute tour of Sploosh.AI Hockey Analytics, with captions on screen and no sound"
      onPlay={() => once('played')}
      onEnded={() => once('finished')}
      className={`mx-auto block aspect-4/5 w-[min(100%,28rem,calc((100dvh-10rem)*0.8))] rounded-2xl bg-[#0b1220]`}
    />
  )
}
