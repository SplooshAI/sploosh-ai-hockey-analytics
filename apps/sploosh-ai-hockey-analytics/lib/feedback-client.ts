// Sends a message from the browser to /api/feedback. Used by the settings form and the Contact page
import { deviceKind } from '@/lib/device'
import type { FeedbackKind } from '@/lib/feedback'
import { getVersionInfo } from '@/lib/version'

export interface FeedbackInput {
  kind: FeedbackKind
  message: string
  email: string
  name?: string
  subject?: string
  /** The hidden trap field, empty for a person */
  website: string
  /** Include the page, app version and device type */
  details: boolean
}

export type FeedbackResult = { ok: true } | { ok: false; message: string }

export async function sendFeedback({ details, ...input }: FeedbackInput): Promise<FeedbackResult> {
  const device = deviceKind(navigator.userAgent, navigator.maxTouchPoints)
  try {
    const response = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...input,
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
    if (response.ok) return { ok: true }
    return { ok: false, message: response.status === 429 ? 'Too many messages. Please try again later.' : 'That did not send. Please try again later.' }
  } catch {
    return { ok: false, message: 'That did not send. Check your connection and try again.' }
  }
}
