'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import Link from 'next/link'
import { Mail } from 'lucide-react'
import { captureUpdatesOpened, type SignupPlace } from '@/lib/analytics'
import { LoadingRink, RINK_CROSSING_MS } from './loading-rink'
import { showSignupForm } from '@/lib/updates'
import { SIGNUP_LABEL, SIGNUP_SHORT, SIGNUP_TINY } from './signup-label'

export function UpdatesSignup({ place, className = '' }: { place: SignupPlace; className?: string }) {
  const [open, setOpen] = useState(false)
  // The form waits for the Zamboni to finish its crossing, however fast Flodesk answers
  const [crossed, setCrossed] = useState(false)
  const container = `fd-${useId().replace(/[^a-z0-9]/gi, '')}`
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const timer = setTimeout(() => showSignupForm(container), 0)
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const crossing = setTimeout(() => setCrossed(true), still ? 0 : RINK_CROSSING_MS)
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      clearTimeout(crossing)
      setCrossed(false)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, container])

  return (
    <>
      {/* The room it has decides the wording, so it stays on one line in a phone or the narrow gear panel */}
      <div className="@container flex w-full justify-center">
        <button
          type="button"
          onClick={() => {
            setOpen(true)
            captureUpdatesOpened(place)
          }}
          aria-label={SIGNUP_LABEL}
          className={`inline-flex min-h-11 max-w-full items-center justify-center gap-2 whitespace-nowrap rounded-md border bg-background px-3 py-2 text-[clamp(13px,3.8vw,14px)] font-medium text-foreground hover:bg-muted ${className}`}
        >
          <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="@[16rem]:hidden">{SIGNUP_TINY}</span>
          <span className="hidden @[16rem]:inline @md:hidden">{SIGNUP_SHORT}</span>
          <span className="hidden @md:inline">{SIGNUP_LABEL}</span>
        </button>
      </div>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 p-3" onClick={() => setOpen(false)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-label={SIGNUP_LABEL}
              // Flodesk's form is black on white in both themes. The height is set up front, so the form
              // arriving behind the rink does not make the dialog jump
              className="flex h-full max-h-176 w-full max-w-lg flex-col gap-2 overflow-y-auto rounded-lg bg-white p-3 text-slate-900 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="min-h-11 self-end rounded-md px-3 text-sm font-medium hover:bg-slate-100">
                Close
              </button>
              <Image src="/sploosh.ai/sploosh-ai-character-transparent.png" alt="Sploosh.AI" width={72} height={64} className="-mt-8 self-center" />
              {/* Flodesk loads only now, so say so until its form covers this line */}
              <div className="relative min-h-52 shrink-0 grow">
                <div className="absolute inset-x-0 top-6">
                  <LoadingRink />
                </div>
                {/* Loading behind the rink: invisible, not removed, so Flodesk can draw into it */}
                <div id={container} data-testid="updates-form" className={`relative min-h-52 ${crossed ? 'not-empty:bg-white' : 'invisible'}`} />
              </div>
              <p className="px-2 text-center text-xs text-slate-600">
                We send an email to confirm it is you. Your details go to Flodesk, our email service. Unsubscribe any time.{' '}
                <Link href="/privacy" onClick={() => setOpen(false)} className="underline">
                  Privacy
                </Link>
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
