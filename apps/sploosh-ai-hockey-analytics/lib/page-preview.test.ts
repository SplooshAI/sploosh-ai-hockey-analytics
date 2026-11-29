import { afterEach, describe, expect, it } from 'vitest'
import { syncPagePreview } from './page-preview'

const site = 'https://hockey-preview.sploosh.ai'
const content = (key: string) => document.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.getAttribute('content')
const load = (url: string, image: string, title = 'Loaded') => {
  document.head.innerHTML = `<meta property="og:url" content="${url}"><meta property="og:image" content="${image}">
    <meta property="og:title" content="${title}"><meta name="twitter:image" content="${image}">`
}

describe('page preview tags', () => {
  afterEach(() => { document.head.innerHTML = '' })

  it('follows a game picked after the plain page loaded', () => {
    load(site, `${site}/opengraph-image`)
    syncPagePreview('?gameId=2026020427')
    expect(content('og:url')).toBe(`${site}/?gameId=2026020427`)
    expect(content('og:image')).toBe(`${site}/api/share-image?gameId=2026020427`)
    expect(content('twitter:image')).toBe(`${site}/api/share-image?gameId=2026020427`)
  })

  it('goes back to the app card on the home view', () => {
    load(`${site}/?gameId=2026020427`, `${site}/api/share-image?gameId=2026020427`)
    syncPagePreview('')
    expect(content('og:image')).toBe(`${site}/opengraph-image`)
  })

  it("leaves a loaded play's wording and image alone while its game is on screen", () => {
    const play = `${site}/api/share-image?gameId=2026020421&event=55`
    load(`${site}/?gameId=2026020421&event=55`, play, 'CAR goal by Aho')
    syncPagePreview('?gameId=2026020421&event=55')
    expect([content('og:image'), content('og:title')]).toEqual([play, 'CAR goal by Aho'])
  })

  it('ignores an address that is not a game', () => {
    load(site, `${site}/opengraph-image`)
    syncPagePreview('?gameId=nope')
    expect(content('og:image')).toBe(`${site}/opengraph-image`)
  })
})
