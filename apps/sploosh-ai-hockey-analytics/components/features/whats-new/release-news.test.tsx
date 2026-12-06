import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { captureWhatsNewTry } from '@/lib/analytics'
import { releases } from '@/lib/releases'
import { readViewLink } from '@/lib/view-link'
import { ReleaseNews } from './release-news'

vi.mock('@/lib/analytics', () => ({ captureWhatsNewTry: vi.fn() }))

const list = [
  { id: 'c', date: '2026-12-05', title: 'Newest', detail: 'No picture' },
  { id: 'b', date: '2026-12-05', title: 'Big one', detail: 'Pictured', art: 'goal-stars', try: { label: 'See it', href: '/?gameId=1' } },
  { id: 'a', date: '2026-12-02', title: 'Older', detail: 'Earlier', try: { label: 'Go there', href: '/' } },
]

describe('ReleaseNews', () => {
  it('puts the newest pictured change up front with a button, and the rest in rows by date', () => {
    render(<ReleaseNews releases={list} />)
    const featured = within(screen.getByRole('article', { name: 'Featured change' }))
    expect(featured.getByText('Big one')).toBeInTheDocument()
    expect(featured.getByRole('link', { name: 'See it' })).toHaveAttribute('href', '/?gameId=1')
    expect(featured.getByTestId('release-art')).toHaveAttribute('data-art', 'goal-stars')
    expect(screen.getByText('Also on December 5')).toBeInTheDocument()
    expect(screen.getByText('December 2')).toBeInTheDocument()
    expect(screen.getAllByText('Big one')).toHaveLength(1)
  })

  it('says which change someone went to try', () => {
    render(<ReleaseNews releases={list} />)
    fireEvent.click(screen.getByText('Go there'))
    expect(captureWhatsNewTry).toHaveBeenCalledWith('a')
  })

  it('only points at places on this site, with filters the shot chart can read', () => {
    for (const release of releases) {
      if (!release.try) continue
      expect(release.try.href).toMatch(/^\/(\?|privacy$|$)/)
      if (release.try.href.includes('view=chart')) expect(readViewLink(release.try.href.slice(1), 2026020451, 'shot_chart')?.show).toContain('goal')
    }
  })
})
