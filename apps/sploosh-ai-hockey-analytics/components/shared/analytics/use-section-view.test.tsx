import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { captureSectionViewed } from '@/lib/analytics'
import { useSectionView } from './use-section-view'

vi.mock('@/lib/analytics', () => ({ captureSectionViewed: vi.fn() }))

let show: (visible: boolean) => void

beforeEach(() => {
  vi.useFakeTimers()
  vi.mocked(captureSectionViewed).mockClear()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        show = (visible) => callback([{ isIntersecting: visible }])
      }
      observe() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const game = (id: number) => ({ id, gameDate: '2026-11-28', awayTeam: { abbrev: 'TOR' }, homeTeam: { abbrev: 'NYR' } })

function Block({ id }: { id: number }) {
  return <div ref={useSectionView<HTMLDivElement>('timeline', game(id))}>x</div>
}

describe('useSectionView', () => {
  it('ignores a section that scrolls past', () => {
    render(<Block id={1} />)
    show(true)
    vi.advanceTimersByTime(500)
    show(false)
    vi.advanceTimersByTime(2000)
    expect(captureSectionViewed).not.toHaveBeenCalled()
  })

  it('reports a section once per game', () => {
    const view = render(<Block id={2} />)
    show(true)
    vi.advanceTimersByTime(1000)
    view.unmount()
    render(<Block id={2} />)
    expect(captureSectionViewed).toHaveBeenCalledTimes(1)
    expect(captureSectionViewed).toHaveBeenCalledWith(game(2), 'timeline')
  })
})
