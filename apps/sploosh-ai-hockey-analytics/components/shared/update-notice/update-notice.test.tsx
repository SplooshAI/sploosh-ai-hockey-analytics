import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import appPackageJson from '../../../package.json'
import { captureUpdateNotice } from '@/lib/analytics'
import { UpdateNotice } from './update-notice'

vi.mock('@/lib/analytics', () => ({ captureUpdateNotice: vi.fn() }))

const current = appPackageJson.version
let live = current
let visibility = 'visible'
const send = vi.fn(async () => new Response(JSON.stringify({ version: live })))

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', send)
  send.mockClear()
  vi.mocked(captureUpdateNotice).mockClear()
  live = current
  visibility = 'visible'
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const tick = () => act(async () => void (await vi.advanceTimersByTimeAsync(10 * 60 * 1000)))
const comeBack = () => act(async () => void document.dispatchEvent(new Event('visibilitychange')))

describe('UpdateNotice', () => {
  it('stays quiet while the version is unchanged', async () => {
    render(<UpdateNotice />)
    await tick()
    expect(send).toHaveBeenCalledWith('/api/version', { cache: 'no-store' })
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('appears once for a newer version and refreshes when asked', async () => {
    const reload = vi.fn()
    render(<UpdateNotice reload={reload} />)
    live = '99.0.0'
    await comeBack()
    await tick()
    expect(screen.getByRole('status')).toHaveTextContent('A new version is available')
    expect(screen.getByRole('status')).toHaveTextContent(`You have v${current}, the latest is v99.0.0`)
    expect(captureUpdateNotice).toHaveBeenCalledTimes(1)
    expect(captureUpdateNotice).toHaveBeenCalledWith('update_notice_shown', current, '99.0.0', 0)
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(reload).toHaveBeenCalledOnce()
    expect(captureUpdateNotice).toHaveBeenCalledWith('update_notice_refreshed', current, '99.0.0', 0)
  })

  it('asks when the window regains focus', async () => {
    render(<UpdateNotice />)
    live = '99.0.0'
    await act(async () => void window.dispatchEvent(new Event('focus')))
    expect(screen.getByRole('status')).toHaveTextContent('A new version is available')
  })

  it('stays away after Later until an even newer version', async () => {
    render(<UpdateNotice />)
    live = '99.0.0'
    await comeBack()
    fireEvent.click(screen.getByRole('button', { name: 'Later' }))
    await tick()
    expect(screen.queryByRole('status')).toBeNull()
    live = '99.1.0'
    await tick()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('does not ask while the tab is hidden, and survives a failed check', async () => {
    visibility = 'hidden'
    render(<UpdateNotice />)
    await tick()
    expect(send).not.toHaveBeenCalled()
    visibility = 'visible'
    send.mockRejectedValueOnce(new Error('offline'))
    await comeBack()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('names what a refresh would bring, and does not greet with it again', async () => {
    const fresh = [1, 2, 3, 4].map((n) => ({ id: `2099-01-0${n}-x`, date: `2099-01-0${n}`, title: `Change ${n}`, detail: '' }))
    send.mockResolvedValueOnce(new Response(JSON.stringify({ version: '99.0.0', releases: fresh })))
    render(<UpdateNotice reload={vi.fn()} />)
    await comeBack()
    const list = screen.getByTestId('change-list')
    expect(list).toHaveTextContent('Change 1')
    expect(list).toHaveTextContent('and 1 more')
    expect(screen.getByRole('link', { name: "What's new" })).toHaveAttribute('href', '/whats-new')
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(window.localStorage.getItem('hockey-news-seen')).toBe('2099-01-01-x')
  })
})
