import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PageLayout } from './page-layout'

vi.mock('./sidebar/sidebar', () => ({
    default: ({ onGameSelect, onHome }: { onGameSelect: (id: number) => void; onHome: () => void }) => (
        <div data-testid="sidebar">
            <button onClick={() => onGameSelect(2026020414)}>pick a game</button>
            <button onClick={onHome}>home</button>
        </div>
    ),
}))

describe('PageLayout', () => {
    it('keeps the sidebar closed on a phone and sends picks to the games page', () => {
        Object.defineProperty(window, 'innerWidth', { value: 375, configurable: true, writable: true })
        const go = vi.fn()
        render(<PageLayout go={go}><p>content</p></PageLayout>)
        expect(screen.getByTestId('sidebar').parentElement!.className).toContain('-translate-x-full')
        // The page brings its own signup, and shares the footer's links
        expect(screen.queryByRole('button', { name: 'Subscribe to Sploosh.AI: Hockey Analytics updates and surprises' })).toBeNull()
        expect(screen.getByRole('link', { name: "What's new" })).toHaveAttribute('href', '/whats-new')
        fireEvent.click(screen.getByText('pick a game'))
        fireEvent.click(screen.getByText('home'))
        expect(go.mock.calls).toEqual([['/?gameId=2026020414'], ['/']])
    })
})
