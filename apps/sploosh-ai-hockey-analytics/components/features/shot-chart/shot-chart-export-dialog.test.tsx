import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ShotChartExportDialog } from './shot-chart-export-dialog'
import { downloadShotChart } from '@/lib/shot-chart-export'

vi.mock('@/lib/shot-chart-export', () => ({
  renderShotChart: vi.fn().mockResolvedValue(new Blob(['<svg/>'])),
  downloadShotChart: vi.fn().mockResolvedValue('download'),
}))

describe('shot chart export dialog', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(cleanup)

  it('sits above the floating scroll button, so its bottom buttons can be tapped', () => {
    render(<ShotChartExportDialog build={() => null} fileName={() => 'chart.svg'} onExported={vi.fn()} onClose={vi.fn()} />)
    expect(screen.getByRole('dialog').parentElement).toHaveClass('z-60')
  })

  const setup = () => {
    const props = {
      build: vi.fn(() => document.createElementNS('http://www.w3.org/2000/svg', 'svg')),
      fileName: (format: string) => `chart.${format}`,
      onExported: vi.fn(),
      onClose: vi.fn(),
    }
    render(<ShotChartExportDialog {...props} />)
    return props
  }

  it('previews first, then downloads with the chosen scorebug size', async () => {
    const props = setup()
    await screen.findByAltText('Preview of the exported shot chart')
    expect(props.build).toHaveBeenLastCalledWith({ size: 'small', legend: false, stats: false })
    expect(downloadShotChart).not.toHaveBeenCalled()

    fireEvent.click(screen.getByText('Large scorebug'))
    await screen.findByAltText('Preview of the exported shot chart')
    expect(props.build).toHaveBeenLastCalledWith({ size: 'large', legend: false, stats: false })

    fireEvent.click(screen.getByLabelText('Legend'))
    fireEvent.click(screen.getByLabelText('Team stats'))
    await screen.findByAltText('Preview of the exported shot chart')
    expect(props.build).toHaveBeenLastCalledWith({ size: 'large', legend: true, stats: true })

    fireEvent.click(screen.getByText('PNG'))
    await waitFor(() => expect(props.onExported).toHaveBeenCalledWith('png', { size: 'large', legend: true, stats: true }, 'download'))
  })

  it('counts nothing when the share sheet is closed without saving', async () => {
    vi.mocked(downloadShotChart).mockResolvedValueOnce('cancelled')
    const props = setup()
    await screen.findByAltText('Preview of the exported shot chart')
    fireEvent.click(screen.getByText('JPG'))
    await waitFor(() => expect(downloadShotChart).toHaveBeenLastCalledWith(expect.anything(), 'chart.jpg', 'jpg'))
    expect(props.onExported).not.toHaveBeenCalled()
  })

  it('uses the latest game data when the scorebug size changes', async () => {
    const blank = () => document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const before = vi.fn(blank)
    const after = vi.fn(blank)
    const props = { fileName: () => 'chart.svg', onExported: vi.fn(), onClose: vi.fn() }
    const view = render(<ShotChartExportDialog {...props} build={before} />)
    view.rerender(<ShotChartExportDialog {...props} build={after} />)
    expect(after).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('Large scorebug'))
    await screen.findByAltText('Preview of the exported shot chart')
    expect(after).toHaveBeenCalledWith({ size: 'large', legend: false, stats: false })
  })

  it('closes with Escape', () => {
    const props = setup()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(props.onClose).toHaveBeenCalled()
  })
})
