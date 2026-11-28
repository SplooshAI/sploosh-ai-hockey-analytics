import { act, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StickyScorebug } from './sticky-scorebug'

let scroll: (isIntersecting: boolean, top: number) => void
const disconnect = vi.fn()

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: object[]) => void) {
        scroll = (isIntersecting, top) => act(() => callback([{ isIntersecting, boundingClientRect: { top } }]))
      }
      observe() {}
      disconnect = disconnect
    },
  )
})
afterEach(() => vi.unstubAllGlobals())

function renderBar(status = '2nd Period - 13:38', showSog = true) {
  const ref = createRef<HTMLDivElement>() as { current: HTMLDivElement | null }
  ref.current = document.createElement('div')
  return render(<StickyScorebug targetRef={ref} away={{ abbrev: 'TOR', score: 2, sog: 21, record: '10-8-2' }} home={{ abbrev: 'NYR', score: 1, record: '12-6-1' }} status={status} showSog={showSog} />)
}

describe('StickyScorebug', () => {
  it('stays hidden while the full scorebug is on screen or below the fold', () => {
    renderBar()
    scroll(true, 10)
    expect(screen.queryByTestId('sticky-scorebug')).toBeNull()
    scroll(false, 900)
    expect(screen.queryByTestId('sticky-scorebug')).toBeNull()
  })

  it('shows score, period and clock once scrolled past, and hides again on the way back', () => {
    renderBar()
    scroll(false, -200)
    expect(screen.getByRole('group').getAttribute('aria-label')).toBe('TOR 2 (21 SOG), NYR 1 (0 SOG), 2nd Period, 13:38 remaining')
    scroll(true, 0)
    expect(screen.queryByTestId('sticky-scorebug')).toBeNull()
  })

  it('shows a status without a clock as it is', () => {
    renderBar('Final (OT)')
    scroll(false, -200)
    expect(screen.getByRole('group').getAttribute('aria-label')).toBe('TOR 2 (21 SOG), NYR 1 (0 SOG), Final (OT)')
  })

  it('shows records instead of shots before the game starts', () => {
    renderBar('7:00 PM EST', false)
    scroll(false, -200)
    expect(screen.getByText('10-8-2')).toBeInTheDocument()
    expect(screen.getByText('12-6-1')).toBeInTheDocument()
    expect(screen.queryByText(/SOG/)).toBeNull()
  })

  it('stops observing when unmounted', () => {
    disconnect.mockClear()
    renderBar().unmount()
    expect(disconnect).toHaveBeenCalled()
  })
})
