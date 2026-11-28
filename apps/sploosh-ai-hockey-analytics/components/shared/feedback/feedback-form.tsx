'use client'

import { useState, type FormEvent } from 'react'
import { captureFeedbackSent } from '@/lib/analytics'
import { deviceKind } from '@/lib/device'
import { FEEDBACK_KINDS, feedbackLabels, MESSAGE_LIMIT, type FeedbackKind } from '@/lib/feedback'
import { getVersionInfo } from '@/lib/version'

const field = 'w-full rounded-md border bg-background px-3 py-2 text-base'

export function FeedbackForm({ onBack }: { onBack: () => void }) {
  const [kind, setKind] = useState<FeedbackKind>('bug')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [details, setDetails] = useState(true)
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | string>('idle')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setState('sending')
    const device = deviceKind(navigator.userAgent, navigator.maxTouchPoints)
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          message,
          email,
          website,
          ...(details
            ? {
                context: {
                  version: getVersionInfo().version,
                  page: window.location.pathname + window.location.search,
                  device: `${device.$device_type}, ${device.$os}, ${device.$browser}, ${window.innerWidth}px wide`,
                },
              }
            : {}),
        }),
      })
      if (!response.ok) return setState(response.status === 429 ? 'Too many messages. Please try again later.' : 'That did not send. Please try again later.')
      captureFeedbackSent(kind)
      setState('sent')
    } catch {
      setState('That did not send. Check your connection and try again.')
    }
  }

  if (state === 'sent') {
    return (
      <div className="space-y-3">
        <p role="status" className="text-sm">Thanks, your message is on its way.</p>
        <button type="button" onClick={onBack} className="min-h-11 w-full rounded-md border text-sm font-medium hover:bg-muted">Back to settings</button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div role="group" aria-label="What kind" className="flex gap-2">
        {FEEDBACK_KINDS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={kind === option}
            onClick={() => setKind(option)}
            className={`min-h-11 flex-1 rounded-md border px-2 text-sm font-medium ${kind === option ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
          >
            {option === 'feature' ? 'Feature' : feedbackLabels[option]}
          </button>
        ))}
      </div>
      <label className="block text-sm font-medium">
        Message
        <textarea required maxLength={MESSAGE_LIMIT} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className={`${field} mt-1`} />
      </label>
      <label className="block text-sm font-medium">
        Email, if you would like a reply
        <input type="email" maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${field} mt-1`} />
      </label>
      {/* People never see this; programs that fill every field do */}
      <input tabIndex={-1} aria-hidden="true" autoComplete="off" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" />
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={details} onChange={(e) => setDetails(e.target.checked)} className="h-5 w-5" />
        Include this page, the app version, and device type
      </label>
      {state !== 'idle' && state !== 'sending' && <p role="alert" className="text-sm text-red-600">{state}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onBack} className="min-h-11 flex-1 rounded-md border text-sm font-medium hover:bg-muted">Back</button>
        <button type="submit" disabled={state === 'sending'} className="min-h-11 flex-1 rounded-md bg-primary text-sm font-medium text-primary-foreground disabled:opacity-50">
          {state === 'sending' ? 'Sending...' : 'Send'}
        </button>
      </div>
    </form>
  )
}
