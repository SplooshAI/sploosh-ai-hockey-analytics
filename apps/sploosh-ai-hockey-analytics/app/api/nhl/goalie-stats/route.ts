import { NextResponse } from 'next/server'
import { fetchGoalieStats } from '@/lib/api/nhl-edge/server/goalie-stats'

export async function GET(request: Request) {
  const gameId = new URL(request.url).searchParams.get('gameId')
  if (!gameId || !/^\d{10}$/.test(gameId)) {
    return NextResponse.json({ error: 'A ten digit gameId is required' }, { status: 400 })
  }

  try {
    return NextResponse.json(await fetchGoalieStats(gameId))
  } catch (error) {
    // The cards still name the goalies and count their saves without this
    console.error('Goalie stats:', error)
    return NextResponse.json({ goalies: {} })
  }
}
