import { describe, expect, it } from 'vitest'
import appPackageJson from '../../../package.json'
import { releases } from '@/lib/releases'
import { GET } from './route'

describe('GET /api/version', () => {
  it('reports the running version and is never cached', async () => {
    const response = GET()
    expect(await response.json()).toEqual({ version: appPackageJson.version, releases: releases.slice(0, 20) })
    expect(response.headers.get('Cache-Control')).toBe('no-store')
  })
})
