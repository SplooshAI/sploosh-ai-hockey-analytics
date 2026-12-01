import { describe, expect, it } from 'vitest'
import { newReleases, releases, unseenReleases } from './releases'

const entry = (id: string, date = id.slice(0, 10)) => ({ id, date, title: id, detail: '' })
const all = [entry('2026-12-02-c'), entry('2026-12-01-b'), entry('2026-11-30-a')]

describe('releases', () => {
  it('lists each change once, newest first, with nothing left blank', () => {
    expect(new Set(releases.map((r) => r.id)).size).toBe(releases.length)
    expect([...releases].map((r) => r.date)).toEqual(releases.map((r) => r.date).sort().reverse())
    for (const release of releases) expect(release.id && release.title && release.detail).toBeTruthy()
  })

  it('finds what the server has that this tab does not, and ignores junk', () => {
    expect(newReleases(all, all.slice(1)).map((r) => r.id)).toEqual(['2026-12-02-c'])
    expect(newReleases(all, all)).toEqual([])
    expect(newReleases(undefined, all)).toEqual([])
    expect(newReleases([null, { id: 3 }], all)).toEqual([])
  })

  it('finds what a returning visitor missed, from an entry or an old date', () => {
    expect(unseenReleases('2026-12-01-b', all).map((r) => r.id)).toEqual(['2026-12-02-c'])
    expect(unseenReleases('2026-11-30', all)).toHaveLength(2)
    expect(unseenReleases(null, all)).toHaveLength(3)
  })
})
