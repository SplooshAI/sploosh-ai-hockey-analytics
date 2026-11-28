'use client'

import { useEffect, useRef } from 'react'
import { captureSectionViewed, type Section } from '@/lib/analytics'

const reported = new Set<string>()

type Game = Parameters<typeof captureSectionViewed>[0]

/**
 * Reports a section once per game per visit, after it has stayed on screen for a second.
 * "On screen" means it reaches the upper three quarters, so tall sections count too.
 */
export function useSectionView<T extends HTMLElement>(section: Section, game: Game | null | undefined) {
  const ref = useRef<T>(null)
  const gameRef = useRef(game)
  const gameId = game?.id

  useEffect(() => {
    gameRef.current = game
  })

  useEffect(() => {
    const element = ref.current
    if (!element || gameId === undefined || typeof IntersectionObserver === 'undefined') return
    const key = `${gameId}:${section}`
    if (reported.has(key)) return

    let timer: ReturnType<typeof setTimeout> | undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer)
        if (!entry.isIntersecting) return
        timer = setTimeout(() => {
          const current = gameRef.current
          if (!current?.awayTeam || !current.homeTeam || reported.has(key)) return
          reported.add(key)
          captureSectionViewed(current, section)
          observer.disconnect()
        }, 1000)
      },
      { rootMargin: '0px 0px -25% 0px' },
    )
    observer.observe(element)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [section, gameId])

  return ref
}
