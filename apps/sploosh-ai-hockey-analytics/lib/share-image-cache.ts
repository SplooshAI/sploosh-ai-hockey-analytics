/**
 * Drawing a share card takes about a second, longer than a first paste in Messages likes to wait.
 * Finished drawings are kept in this server's memory, and requests for the same card share one drawing.
 */

export const LIVE_TTL_MS = 30_000
export const FINAL_TTL_MS = 3_600_000
/** About 120 KB a card, so this stays around 12 MB on the small VM */
export const MAX_CARDS = 100

/** Set by the renderer to say how long its card stays true. A response without it is not kept */
export const TTL_HEADER = 'x-share-ttl-ms'

interface Card {
  body: ArrayBuffer
  headers: [string, string][]
  expires: number
}

const cards = new Map<string, Card>()
const drawing = new Map<string, Promise<Card | Response>>()

const serve = (card: Card) => new Response(card.body.slice(0), { headers: card.headers })

async function draw(key: string, render: () => Promise<Response>): Promise<Card | Response> {
  const response = await render()
  const ttl = Number(response.headers.get(TTL_HEADER))
  if (response.status !== 200 || !ttl) return response
  const body = await response.arrayBuffer()
  const headers = [...response.headers].filter(([name]) => name !== TTL_HEADER)
  const card = { body, headers, expires: Date.now() + ttl }
  cards.delete(key)
  cards.set(key, card)
  while (cards.size > MAX_CARDS) cards.delete(cards.keys().next().value as string)
  return card
}

export async function cachedShareImage(key: string, render: () => Promise<Response>): Promise<Response> {
  const kept = cards.get(key)
  if (kept && kept.expires > Date.now()) return serve(kept)

  let pending = drawing.get(key)
  if (!pending) {
    pending = draw(key, render).finally(() => drawing.delete(key))
    drawing.set(key, pending)
  }
  const result = await pending
  return result instanceof Response ? result.clone() : serve(result)
}

export function clearShareImageCache() {
  cards.clear()
  drawing.clear()
}

/**
 * Starts the card while the preview is still reading the page, so it is ready when asked for.
 * It goes through this server's own address, since the page and the image route share no memory.
 */
export function prewarmShareImage(path: string) {
  if (process.env.NODE_ENV === 'test') return
  void fetch(`http://127.0.0.1:${process.env.PORT || 3000}${path}`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) })
    .then((response) => response.arrayBuffer())
    .catch(() => {})
}
