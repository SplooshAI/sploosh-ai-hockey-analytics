'use client'

import { useEffect, useState } from 'react'
import type { GoalieShift } from '@/lib/api/nhl-edge/server/goalie-shifts'

const NONE: GoalieShift[] = []

/** When each goalie came on. Empty until it arrives, or when the NHL has not published it */
export function useGoalieShifts(gameId: number | undefined, plays: number): GoalieShift[] {
  const [found, setFound] = useState<{ gameId?: number; shifts: GoalieShift[] }>({ shifts: [] })
  useEffect(() => {
    if (!gameId || !plays) return
    const abort = new AbortController()
    const ask = async () => {
      const response = await fetch(`/api/nhl/goalie-shifts?gameId=${gameId}`, { signal: abort.signal })
      const { shifts } = await response.json()
      if (shifts?.length) setFound({ gameId, shifts })
    }
    // The cards keep their first-shot times without this
    ask().catch(() => {})
    return () => abort.abort()
  }, [gameId, plays])
  return found.gameId === gameId ? found.shifts : NONE
}
