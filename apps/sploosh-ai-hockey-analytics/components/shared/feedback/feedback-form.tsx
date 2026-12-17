'use client'

import { useState, type FormEvent } from 'react'
import { captureFeedbackSent } from '@/lib/analytics'
import { FEEDBACK_KINDS, feedbackLabels, MESSAGE_LIMIT, type FeedbackKind } from '@/lib/feedback'
import { sendFeedback } from '@/lib/feedback-client'

const field = 'w-full rounded-md border bg-background px-3 py-2 text-base'

export function FeedbackForm({ onBack }: { onBack: () => void }) {
  const [kind, setKind] = useState<FeedbackKind>('bug')
  const [message, setMessage] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [website, setWebsite] = useState('')
  const [details, setDetails] = useState(true)
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | string>('idle')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setState('sending')
    const result = await sendFeedback({ kind, message, name, email, website, details })
    if (!result.ok) return setState(result.message)
    captureFeedbackSent(kind, 'settings')
    setState('sent')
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
            className={`min-h-11 flex-1 rounded-md border px-1 text-sm font-medium ${kind === option ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
          >
            {option === 'feature' ? 'Feature' : feedbackLabels[option]}
          </button>
        ))}
      </div>
      <label className="block text-sm font-medium">
        Message
        <textarea required maxLength={MESSAGE_LIMIT} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className={`${field} mt-1`} />
      </label>
      <p className="text-sm text-muted-foreground">Add your name and email only if you would like a reply. They are used only to reply to you.</p>
      <label className="block text-sm font-medium">
        Name
        <input maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={`${field} mt-1`} />
      </label>
      <label className="block text-sm font-medium">
        Email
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
