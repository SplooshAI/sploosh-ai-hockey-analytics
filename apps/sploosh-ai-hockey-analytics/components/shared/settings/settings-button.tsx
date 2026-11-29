'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { Settings } from 'lucide-react'
import { AnalyticsCategories } from '@/components/shared/analytics/analytics-categories'
import { FeedbackForm } from '@/components/shared/feedback/feedback-form'
import { UpdatesSignup } from '@/components/shared/updates/updates-signup'
import { AnalyticsPreference } from '@/components/shared/analytics/analytics-preference'

export function SettingsButton() {
  const [open, setOpen] = useState(false)
  const [writing, setWriting] = useState(false)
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
        onClick={() => {
          setWriting(false)
          setOpen(true)
        }}
        aria-label="Settings"
        title="Settings"
        className="absolute right-0 flex h-11 w-11 items-center justify-center rounded-md hover:bg-background/60"
      >
        <Settings className="h-5 w-5" aria-hidden="true" />
      </button>
      {open &&
        // The sidebar is transformed on small screens, which would trap a fixed dialog inside it
        createPortal(
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-3" onClick={() => setOpen(false)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-label={writing ? 'Send feedback' : 'Settings'}
              className="flex max-h-full w-full max-w-md flex-col gap-3 overflow-y-auto rounded-lg bg-background p-4 text-foreground shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold">{writing ? 'Send feedback' : 'Settings'}</h2>
                <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="min-h-11 rounded-md px-3 text-sm font-medium hover:bg-muted">
                  Close
                </button>
              </div>
              {writing ? (
                <FeedbackForm onBack={() => setWriting(false)} />
              ) : (
                <>
                  <button type="button" onClick={() => setWriting(true)} className="min-h-11 shrink-0 rounded-md border text-sm font-medium hover:bg-muted">
                    Report a bug or send feedback
                  </button>
                  <UpdatesSignup place="settings" />
                  <p className="text-sm text-muted-foreground">Anonymous analytics help improve the app. Your choices are saved in this browser.</p>
                  <AnalyticsPreference />
                  <AnalyticsCategories />
                  <Link href="/privacy" className="inline-flex min-h-11 items-center text-sm underline">
                    What we collect
                  </Link>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
