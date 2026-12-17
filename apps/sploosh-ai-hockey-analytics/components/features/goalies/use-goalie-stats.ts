'use client'

import { useEffect, useState } from 'react'
import type { GoalieStatsAnswer } from '@/lib/utils/goalie-stats'

const NONE: GoalieStatsAnswer = { goalies: {} }

/** The box score and season numbers, asked again as the game moves on. Empty until they arrive */
export function useGoalieStats(gameId: number | undefined, progress: string): GoalieStatsAnswer {
  const [found, setFound] = useState<{ gameId?: number; answer: GoalieStatsAnswer }>({ answer: NONE })
  useEffect(() => {
    if (!gameId) return
    const abort = new AbortController()
    const ask = async () => {
      const response = await fetch(`/api/nhl/goalie-stats?gameId=${gameId}`, { signal: abort.signal })
      const answer = await response.json()
      // A failed refresh keeps the numbers already on screen
      if (Object.keys(answer?.goalies ?? {}).length) setFound({ gameId, answer })
    }
    // The cards stand without these
    ask().catch(() => {})
    return () => abort.abort()
  }, [gameId, progress])
  return found.gameId === gameId ? found.answer : NONE
}
