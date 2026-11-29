import { afterEach, describe, expect, it, vi } from 'vitest'
import { cachedShareImage, clearShareImageCache, MAX_CARDS, TTL_HEADER } from './share-image-cache'

const card = (text: string, ttl?: number) => async () =>
  new Response(text, { headers: { 'content-type': 'image/png', ...(ttl ? { [TTL_HEADER]: String(ttl) } : {}) } })

describe('share image cache', () => {
  afterEach(() => {
    clearShareImageCache()
    vi.useRealTimers()
  })

  it('draws once, serves the kept card, and draws again when it expires', async () => {
    vi.useFakeTimers()
    const render = vi.fn(card('one', 1000))
    const first = await cachedShareImage('a', render)
    const second = await cachedShareImage('a', render)
    expect([await first.text(), await second.text()]).toEqual(['one', 'one'])
    expect(second.headers.get('content-type')).toBe('image/png')
    expect(second.headers.get(TTL_HEADER)).toBeNull()
    expect(render).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1001)
    await cachedShareImage('a', render)
    expect(render).toHaveBeenCalledTimes(2)
  })

  it('shares one drawing between requests that arrive together', async () => {
    const render = vi.fn(card('one', 1000))
    const both = await Promise.all([cachedShareImage('a', render), cachedShareImage('a', render)])
    expect(await Promise.all(both.map((r) => r.text()))).toEqual(['one', 'one'])
    expect(render).toHaveBeenCalledTimes(1)
  })

  it('keeps neither redirects, nor cards with no lifetime, nor failures', async () => {
    const redirect = vi.fn(async () => Response.redirect('https://example.com/x', 307))
    expect((await cachedShareImage('r', redirect)).status).toBe(307)
    await cachedShareImage('r', redirect)
    expect(redirect).toHaveBeenCalledTimes(2)

    const unkept = vi.fn(card('mock'))
    await cachedShareImage('m', unkept)
    await cachedShareImage('m', unkept)
    expect(unkept).toHaveBeenCalledTimes(2)

    await expect(cachedShareImage('f', async () => { throw new Error('down') })).rejects.toThrow('down')
    expect(await (await cachedShareImage('f', card('back', 1000))).text()).toBe('back')
  })

  it('drops the oldest card once full', async () => {
    for (let i = 0; i <= MAX_CARDS; i++) await cachedShareImage(`k${i}`, card('x', 60_000))
    const again = vi.fn(card('x', 60_000))
    await cachedShareImage('k0', again)
    await cachedShareImage(`k${MAX_CARDS}`, again)
    expect(again).toHaveBeenCalledTimes(1)
  })
})
