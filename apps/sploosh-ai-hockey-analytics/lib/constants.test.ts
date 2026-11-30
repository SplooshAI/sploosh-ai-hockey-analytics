import { describe, expect, it } from 'vitest'
import { SITE } from './constants'

describe('SITE branding', () => {
  it('names the preview on titles, images, and in-app branding', () => {
    expect(SITE.name).toBe('🏒 Sploosh.AI: Hockey Analytics [PREVIEW]')
    expect(SITE.product).toBe('Hockey Analytics [PREVIEW]')
    expect(SITE.brand).toBe('Sploosh.AI Hockey Analytics [PREVIEW]')
  })
})
