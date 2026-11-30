import { describe, expect, it } from 'vitest'
import { SITE } from './constants'

describe('SITE branding', () => {
  it('uses one wording for titles, images, and in-app branding', () => {
    expect(SITE.brand).toBe('Sploosh.AI: Hockey Analytics [PREVIEW]')
    expect(`${SITE.title} ${SITE.tag}`).toBe(SITE.brand)
    expect(SITE.name).toBe(`🏒 ${SITE.brand}`)
  })
})
