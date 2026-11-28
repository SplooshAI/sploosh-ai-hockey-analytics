import { fireEvent, render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { capturePlayEvent, type PlayRef } from '@/lib/analytics'
import { VideoOverlay } from './video-overlay'

vi.mock('@/lib/analytics', () => ({ capturePlayEvent: vi.fn() }))

const play: PlayRef = {
  surface: 'timeline',
  game: { id: 1, gameDate: '2026-11-28', awayTeam: { abbrev: 'TOR' }, homeTeam: { abbrev: 'NYR' } },
  eventType: 'goal',
  period: 2,
  eventId: 7,
}
const props = { videoUrl: 'https://players.brightcove.net/x/index.html?videoId=1', playerName: 'A Player', onClose: () => {} }

describe('VideoOverlay analytics', () => {
  beforeEach(() => vi.mocked(capturePlayEvent).mockClear())

  it('reports a replay once, even when the game data refreshes', () => {
    const view = render(<VideoOverlay {...props} play={play} />)
    view.rerender(<VideoOverlay {...props} play={{ ...play }} />)
    expect(capturePlayEvent).toHaveBeenCalledTimes(1)
    expect(capturePlayEvent).toHaveBeenCalledWith('replay_opened', play)
  })

  it('reports a video that cannot play', () => {
    const view = render(<VideoOverlay {...props} play={play} />)
    fireEvent(
      window,
      new MessageEvent('message', { origin: 'https://players.brightcove.net', data: { type: 'error' } }),
    )
    expect(view.queryByTitle(/Goal Highlight/)).toBeNull()
    expect(capturePlayEvent).toHaveBeenCalledWith('replay_failed', play)
  })
})
