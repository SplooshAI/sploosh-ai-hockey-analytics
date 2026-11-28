import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from './route'

const get = (path: string) => GET(new Request(`http://localhost/api/team-logo?path=${encodeURIComponent(path)}`))

describe('team logo route', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('serves an NHL team logo', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('<svg/>'))
    vi.stubGlobal('fetch', fetch)
    const response = await get('/logos/nhl/svg/SEA_light.svg')
    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('image/svg+xml')
    expect(fetch.mock.calls[0][0]).toBe('https://assets.nhle.com/logos/nhl/svg/SEA_light.svg')
  })

  it.each(['', '/etc/passwd', '//example.com/a.svg', '/logos/nhl/svg/../../x.svg', 'https://example.com/a.svg'])(
    'refuses %s without fetching',
    async (path) => {
      const fetch = vi.fn()
      vi.stubGlobal('fetch', fetch)
      expect((await get(path)).status).toBe(400)
      expect(fetch).not.toHaveBeenCalled()
    },
  )
})
