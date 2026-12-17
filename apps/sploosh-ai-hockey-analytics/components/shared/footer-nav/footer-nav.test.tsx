import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SplooshCopyright } from '@/components/shared/sploosh-copyright/sploosh-copyright'

vi.mock('next/navigation', () => ({ usePathname: () => '/privacy' }))

describe('the footer', () => {
  it("keeps What's new, Contact and Privacy together, once each, and marks the page you are on", () => {
    render(<SplooshCopyright variant="footer" />)
    const nav = screen.getByRole('navigation', { name: 'About this app' })
    expect(screen.getAllByRole('link', { name: "What's new" })).toHaveLength(1)
    expect(screen.getAllByRole('link', { name: 'Privacy' })).toHaveLength(1)
    expect(screen.getAllByRole('link', { name: 'Contact' })).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact')
    expect(nav).toContainElement(screen.getByRole('link', { name: 'Contact' }))
    expect(nav).toContainElement(screen.getByRole('link', { name: "What's new" }))
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: "What's new" })).not.toHaveAttribute('aria-current')
  })
})
