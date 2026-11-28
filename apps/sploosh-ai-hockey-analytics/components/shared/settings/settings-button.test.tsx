import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { categoryEnabled, setAnalyticsEnabled, setCategoryEnabled } from '@/lib/analytics'
import { SettingsButton } from './settings-button'

describe('settings', () => {
  afterEach(() => {
    cleanup()
    setCategoryEnabled('plays', true)
    setAnalyticsEnabled(true)
  })

  it('turns one kind of analytics off and remembers it', () => {
    render(<SettingsButton />)
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Plays and replays' }))
    expect(categoryEnabled('plays')).toBe(false)
    expect(categoryEnabled('browsing')).toBe(true)
  })

  it('disables the choices while analytics is off, and closes with Escape', () => {
    render(<SettingsButton />)
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Analytics' }))
    expect(screen.getByRole('switch', { name: 'Browsing' })).toBeDisabled()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
