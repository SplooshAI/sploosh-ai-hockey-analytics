import { NextResponse } from 'next/server'
import { ApiError } from '@/lib/api/nhl-edge/server/client'
import { fetchSharedNHLEdge } from '@/lib/api/nhl-edge/server/shared'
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
        return NextResponse.json(data)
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