export const FEEDBACK_KINDS = ['bug', 'feature', 'feedback', 'other'] as const
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number]
export const feedbackLabels: Record<FeedbackKind, string> = { bug: 'Bug', feature: 'Feature request', feedback: 'Feedback', other: 'Other' }
export const MESSAGE_LIMIT = 3000

export interface Feedback {
  kind: FeedbackKind
  message: string
  email?: string
  /** Who is writing, if they said */
  name?: string
  /** A short title for the message, if they gave one */
  subject?: string
  /** Page details the sender chose to include */
  context?: { version: string; page: string; device: string }
}

const emailPattern = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/

const short = (value: unknown, limit: number) =>
  typeof value === 'string' && value.length <= limit ? value.replace(/[\r\n]+/g, ' ').trim() : ''

/** The submission if every part of it is acceptable, otherwise null */
export function parseFeedback(body: unknown): Feedback | null {
  if (!body || typeof body !== 'object') return null
  const { kind, message, email, name, subject, context } = body as Record<string, unknown>
  if (!FEEDBACK_KINDS.includes(kind as FeedbackKind)) return null
  const text = typeof message === 'string' ? message.trim() : ''
  if (!text || text.length > MESSAGE_LIMIT) return null
  if (email !== undefined && email !== '' && (typeof email !== 'string' || email.length > 254 || !emailPattern.test(email))) return null
  const who = short(name, 120)
  const topic = short(subject, 200)
  const details = context && typeof context === 'object' ? (context as Record<string, unknown>) : null
  return {
    kind: kind as FeedbackKind,
    message: text,
    ...(email ? { email: email as string } : {}),
    ...(who ? { name: who } : {}),
    ...(topic ? { subject: topic } : {}),
    ...(details
      ? { context: { version: short(details.version, 20), page: short(details.page, 300), device: short(details.device, 100) } }
      : {}),
  }
}
