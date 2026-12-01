import type { NHLEdgeScheduleResponse } from '@/lib/api/nhl-edge/types/nhl-edge'

/** `details` adds each game's special event and arena city, which the scores feed does not send */
export async function getScores(date: string, { details = false } = {}): Promise<NHLEdgeScheduleResponse> {
    const response = await fetch(`/api/nhl/scores?date=${date}${details ? '&details=1' : ''}`)

    if (!response.ok) {
        throw new Error('Failed to fetch scores')
    }

    return response.json()
} 