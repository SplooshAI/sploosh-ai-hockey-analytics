import { NextResponse } from 'next/server'
import { fetchGoalieShifts, type GoalieShift } from '@/lib/api/nhl-edge/server/goalie-shifts'
import { fetchSharedNHLEdge, MAX_ENTRIES, ttlFor } from '@/lib/api/nhl-edge/server/shared'
import { NHL_EDGE_ENDPOINTS } from '@/lib/api/nhl-edge/endpoints'

/** Visitors share one answer, for as long as the game's own data would be kept */
const kept = new Map<string, { shifts: GoalieShift[]; expires: number }>()

export async function GET(request: Request) {
  const gameId = new URL(request.url).searchParams.get('gameId')
  if (!gameId || !/^\d{10}$/.test(gameId)) {
    return NextResponse.json({ error: 'A ten digit gameId is required' }, { status: 400 })
  }

  const entry = kept.get(gameId)
  if (entry && entry.expires > Date.now()) return NextResponse.json({ shifts: entry.shifts })

  try {
    const endpoint = NHL_EDGE_ENDPOINTS.playByPlay(gameId)
    const game = await fetchSharedNHLEdge<any>(endpoint)
    const shifts = await fetchGoalieShifts(gameId, game)
    kept.delete(gameId)
    kept.set(gameId, { shifts, expires: Date.now() + ttlFor(endpoint, game) })
    while (kept.size > MAX_ENTRIES) kept.delete(kept.keys().next().value as string)
    return NextResponse.json({ shifts })
  } catch (error) {
    // The card keeps its first-shot times without this
    console.error('Goalie shifts:', error)
    return NextResponse.json({ shifts: [] })
  }
}
