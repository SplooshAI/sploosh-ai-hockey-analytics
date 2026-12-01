import { NextResponse } from 'next/server'
import { ApiError } from '@/lib/api/nhl-edge/server/client'
import { fetchSharedNHLEdge } from '@/lib/api/nhl-edge/server/shared'
import { withGameDetails } from '@/lib/api/nhl-edge/server/game-details'
import { NHL_EDGE_ENDPOINTS } from '@/lib/api/nhl-edge/endpoints'
import type { NHLEdgeScheduleResponse } from '@/lib/api/nhl-edge/types/nhl-edge'

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date')

    if (!date) {
        return NextResponse.json({ error: 'Date parameter is required' }, { status: 400 })
    }

    try {
        const data = await fetchSharedNHLEdge<NHLEdgeScheduleResponse>(NHL_EDGE_ENDPOINTS.scores(date))
        // The games list asks for each game's special event and city along with the scores
        if (searchParams.get('details') !== '1' || !Array.isArray(data.games)) return NextResponse.json(data)
        return NextResponse.json({ ...data, games: await withGameDetails(data.games) })
    } catch (error) {
        console.error('NHL Edge API Error:', error)

        if (error instanceof ApiError) {
            return NextResponse.json(
                { error: error.message },
                { status: error.status }
            )
        }

        return NextResponse.json(
            { error: 'Failed to fetch data from the NHL Edge API' },
            { status: 500 }
        )
    }
} 