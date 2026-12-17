// Emails a visitor's feedback to the maintainer through Postmark. The addresses and token are
// server settings, so none of them reach the browser
import { feedbackLabels, parseFeedback } from '@/lib/feedback'

const WINDOW_MS = 10 * 60 * 1000
const PER_SENDER = 5
const PER_DAY = 100
// One app server runs, so counting in memory is enough
const recent = new Map<string, number[]>()
let day = { date: '', count: 0 }

function allow(sender: string, now: number) {
  const date = new Date(now).toISOString().slice(0, 10)
  if (day.date !== date) {
    day = { date, count: 0 }
    recent.clear()
  }
  const times = (recent.get(sender) ?? []).filter((time) => now - time < WINDOW_MS)
  if (times.length >= PER_SENDER || day.count >= PER_DAY) return false
  recent.set(sender, [...times, now])
  day.count += 1
  return true
}

const reply = (status: number, message: string) => Response.json({ message }, { status })

export async function POST(request: Request) {
  // A JSON content type cannot be sent from another site without permission this route never gives
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415, 'Unsupported')
  const raw = await request.text()
  if (raw.length > 8000) return reply(413, 'Too long')
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return reply(400, 'Invalid feedback')
  }

  // A filled trap field gets the normal answer without sending anything
  if ((body as { website?: unknown })?.website) return reply(200, 'Sent')
  const feedback = parseFeedback(body)
  if (!feedback) return reply(400, 'Invalid feedback')

  const token = process.env.POSTMARK_API_KEY
  const from = process.env.FEEDBACK_FROM_ADDRESS
  const to = process.env.FEEDBACK_TO_ADDRESS || from
  if (!token || !from) return reply(503, 'Feedback is not set up')
  if (!allow(request.headers.get('cf-connecting-ip') ?? 'unknown', Date.now())) return reply(429, 'Too many messages, try again later')

  const { kind, message, email, name, subject, context } = feedback
  try {
    const response = await fetch('https://api.postmarkapp.com/email', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Postmark-Server-Token': token },
      body: JSON.stringify({
        From: from,
        To: to,
        ...(email ? { ReplyTo: email } : {}),
        Subject: `Hockey Analytics: ${feedbackLabels[kind]}${subject ? ` - ${subject}` : ''}`,
        TextBody: [
          // Who it is from comes first, so the answer to "can I reply?" is the first thing read
          `Name: ${name ?? 'not given'}`,
          `Reply address: ${email ? `${email} (reply to this email to answer)` : 'not given, they did not ask for a reply'}`,
          '',
          '---',
          message,
          '',
          '---',
          ...(context ? [`Version: ${context.version}`, `Page: ${context.page}`, `Device: ${context.device}`] : ['Page details not included']),
        ].join('\n'),
        MessageStream: 'outbound',
      }),
    })
    if (!response.ok) throw new Error(`Postmark answered ${response.status}`)
  } catch (error) {
    // Never log the message or the address
    console.error('Feedback email failed:', (error as Error).message)
    return reply(502, 'Could not send')
  }
  return reply(200, 'Sent')
}
