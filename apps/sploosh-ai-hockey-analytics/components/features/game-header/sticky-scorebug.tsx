'use client'
import { useEffect, useState, type RefObject } from 'react'
import { EventScorebug } from '@/components/features/game-timeline/event-scorebug'

interface StickyTeam {
  abbrev?: string
  logo?: string
  score?: number
  sog?: number
  record?: string
}

interface StickyScorebugProps {
  /** The full-size scorebug; the compact bar shows once it has scrolled off the top */
  targetRef: RefObject<HTMLElement | null>
  away?: StickyTeam
  home?: StickyTeam
  /** True once the game has started: shots on goal show instead of the records */
  showSog: boolean
  /** The header's status line; "2nd Period - 13:38" is split into period and clock */
  status: string
}

/**
 * The collapsed form of the game header, pinned to the top of the content column. It is fixed rather
 * than sticky because sticky would let go at the end of the header's own card.
 */
export function StickyScorebug({ targetRef, away, home, status, showSog }: StickyScorebugProps) {
  const [scrolledPast, setScrolledPast] = useState(false)

  useEffect(() => {
    const target = targetRef.current
    if (!target || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1]
      // Out of view below the fold does not count, only off the top
      setScrolledPast(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [targetRef])

  if (!scrolledPast) return null
  const [period, clock] = status.split(' - ')
  const note = (team?: StickyTeam) => (showSog ? `${team?.sog ?? 0} SOG` : team?.record)

  return (
    <div
      data-testid="sticky-scorebug"
      // The left padding on small screens clears the fixed menu button; z-20 stays under the sidebar
      className="fixed inset-x-0 top-0 z-20 flex h-16 items-center justify-center border-b border-border/50 bg-background/90 pl-[68px] pr-3 backdrop-blur-sm motion-safe:animate-in motion-safe:slide-in-from-top lg:left-64 lg:px-3"
    >
      <EventScorebug
        away={away}
        home={home}
        score={{ away: away?.score ?? 0, home: home?.score ?? 0 }}
        period={period}
        clock={clock}
        notes={{ away: note(away), home: note(home) }}
      />
    </div>
  )
}
