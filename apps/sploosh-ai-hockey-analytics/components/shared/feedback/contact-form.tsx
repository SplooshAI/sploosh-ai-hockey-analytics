'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { captureFeedbackSent } from '@/lib/analytics'
import { FEEDBACK_KINDS, feedbackLabels, MESSAGE_LIMIT, type FeedbackKind } from '@/lib/feedback'
import { sendFeedback } from '@/lib/feedback-client'

const field = 'mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-base font-normal'
const label = 'block text-sm font-medium'
const optional = <span className="font-normal text-muted-foreground"> (optional)</span>

/** The Contact page's form: ask for a feature, report a bug, share feedback, or write about anything else */
export function ContactForm({ initialKind }: { initialKind?: string }) {
  const [kind, setKind] = useState<FeedbackKind>(FEEDBACK_KINDS.find((option) => option === initialKind) ?? 'feedback')
  const [values, setValues] = useState({ name: '', email: '', subject: '', message: '', website: '' })
  const [details, setDetails] = useState(true)
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | string>('idle')
  const set = (key: keyof typeof values) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setState('sending')
    const result = await sendFeedback({ kind, ...values, details })
    if (!result.ok) return setState(result.message)
    captureFeedbackSent(kind, 'contact_page')
    setState('sent')
  }

  if (state === 'sent') {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="status">Thanks, your message is on its way.</p>
        <Link href="/" className="inline-flex min-h-11 items-center underline">
          Back to games
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <fieldset className="min-w-0">
        <legend className={label}>What is this about?</legend>
        <div className="mt-1 grid grid-cols-1 gap-x-6 min-[400px]:grid-cols-2">
          {FEEDBACK_KINDS.map((option) => (
            <label key={option} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="radio" name="kind" value={option} checked={kind === option} onChange={() => setKind(option)} className="h-5 w-5" />
              {feedbackLabels[option]}
            </label>
          ))}
        </div>
      </fieldset>
      <p id="contact-reply-hint" className="text-sm text-muted-foreground">
        Add your name and email only if you would like a reply. They are used only to reply to you, and never in analytics.
      </p>
      <label className={label}>
        Name{optional}
        <input maxLength={120} autoComplete="name" value={values.name} onChange={set('name')} className={field} />
      </label>
      <label className={label}>
        Email{optional}
        <input type="email" maxLength={254} autoComplete="email" aria-describedby="contact-reply-hint" value={values.email} onChange={set('email')} className={field} />
      </label>
      <label className={label}>
        Subject{optional}
        <input maxLength={200} value={values.subject} onChange={set('subject')} className={field} />
      </label>
      <label className={label}>
        Message
        <textarea required maxLength={MESSAGE_LIMIT} rows={6} value={values.message} onChange={set('message')} className={field} />
      </label>
      {/* People never see this; programs that fill every field do */}
      <input tabIndex={-1} aria-hidden="true" autoComplete="off" name="website" value={values.website} onChange={set('website')} className="hidden" />
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={details} onChange={(e) => setDetails(e.target.checked)} className="h-5 w-5" />
        Include this page, the app version, and device type
      </label>
      {state !== 'idle' && state !== 'sending' && <p role="alert" className="text-sm text-red-600">{state}</p>}
      <button type="submit" disabled={state === 'sending'} className="min-h-11 rounded-md bg-primary text-sm font-medium text-primary-foreground disabled:opacity-50">
        {state === 'sending' ? 'Sending...' : 'Send'}
      </button>
    </form>
  )
}
