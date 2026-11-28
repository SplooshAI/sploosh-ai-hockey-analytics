import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SharePlayButton } from './share-play-button'
import { capturePlayEvent, type PlayRef } from '@/lib/analytics'

vi.mock('@/lib/analytics', () => ({ capturePlayEvent: vi.fn() }))

const play: PlayRef = {
  surface: 'timeline',
  game: { id: 2026020001, gameDate: '2026-11-27', awayTeam: { abbrev: 'SEA' }, homeTeam: { abbrev: 'EDM' } },
  eventType: 'goal',
  period: 1,
  eventId: 42,
}
const url = 'https://hockey-preview.sploosh.ai/?gameId=2026020001&event=42'

describe('share a play', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('copies the play link when there is no share sheet', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    render(<SharePlayButton play={play} title="SEA goal" />)
    fireEvent.click(screen.getByRole('button', { name: 'Share SEA goal' }))
    await screen.findByText('Link copied')
    expect(writeText).toHaveBeenCalledWith(url)
    expect(capturePlayEvent).toHaveBeenCalledWith('play_shared', play, { method: 'copied', replay: false })
  })

  it('shares a goal with a clip so the replay opens', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const goal = { ...play, game: { ...play.game, plays: [{ eventId: 42, typeDescKey: 'goal', details: { highlightClip: 9 } }] } }
    render(<SharePlayButton play={goal} title="SEA goal" />)
    fireEvent.click(screen.getByRole('button'))
    await screen.findByText('Link copied')
    expect(writeText).toHaveBeenCalledWith(`${url}&replay=1`)
  })

  it('uses the share sheet, and a cancelled one sends nothing', async () => {
    const share = vi.fn().mockRejectedValue(Object.assign(new Error('closed'), { name: 'AbortError' }))
    vi.stubGlobal('navigator', { share })
    render(<SharePlayButton play={play} title="SEA goal" />)
    fireEvent.click(screen.getByRole('button'))
    await waitFor(() => expect(share).toHaveBeenCalledWith({ title: 'SEA goal', url }))
    expect(capturePlayEvent).not.toHaveBeenCalled()
    expect(screen.getByText('Share')).toBeInTheDocument()
  })
})
