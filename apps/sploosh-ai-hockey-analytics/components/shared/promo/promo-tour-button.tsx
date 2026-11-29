'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Play, X } from 'lucide-react'
import { PromoVideo } from './promo-video'

/** A small way in to the tour, which opens over the page so the screen stays as it is until asked */
export function PromoTourButton() {
  const [open, setOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[#236CDB] px-5 text-sm font-semibold text-white hover:bg-[#1b58b5]"
      >
        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
        Watch the 1-minute tour
      </button>
      {open &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label="One minute tour" className="fixed inset-0 z-70 flex flex-col items-center justify-center gap-2 bg-black/85 p-3" onClick={() => setOpen(false)}>
            <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-sm font-medium text-white hover:bg-white/10">
              <X className="h-4 w-4" aria-hidden="true" />
              Close
            </button>
            <div className="w-full" onClick={(event) => event.stopPropagation()}>
              <PromoVideo place="home" autoPlay />
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
