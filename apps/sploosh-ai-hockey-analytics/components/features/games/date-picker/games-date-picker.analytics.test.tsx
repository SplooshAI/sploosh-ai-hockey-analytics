import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { captureDateChanged } from '@/lib/analytics'
import { GamesDatePicker } from './games-date-picker'

vi.mock('@/lib/analytics', () => ({ captureDateChanged: vi.fn() }))

describe('GamesDatePicker analytics', () => {
  it('reports the arrows with the date they move to', () => {
    const onDateChange = vi.fn()
    render(<GamesDatePicker date={new Date(2026, 10, 28)} onDateChange={onDateChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }))
    expect(captureDateChanged).toHaveBeenCalledWith(new Date(2026, 10, 29), 'arrow')
    expect(onDateChange).toHaveBeenCalledWith(new Date(2026, 10, 29))
  })
})
