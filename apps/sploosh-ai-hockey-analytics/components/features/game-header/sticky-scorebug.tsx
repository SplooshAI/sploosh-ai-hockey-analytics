'use client'
import { useEffect, useState, type RefObject } from 'react'
import { EventScorebug } from '@/components/features/game-timeline/event-scorebug'

interface StickyScorebugProps {
  /** The full-size scorebug; the compact bar shows once it has scrolled off the top */
  targetRef: RefObject<HTMLElement | null>
  away?: { abbrev?: string; logo?: string; score?: number }
  home?: { abbrev?: string; logo?: string; score?: number }
  /** The header's status line; "2nd Period - 13:38" is split into period and clock */
  status: string
}

/**
 * The collapsed form of the game header, pinned to the top of the content column. It is fixed rather
 * than sticky because sticky would let go at the end of the header's own card.
 */
export function StickyScorebug({ targetRef, away, home, status }: StickyScorebugProps) {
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

  return (
    <div
      data-testid="sticky-scorebug"
      // The left padding on small screens clears the fixed menu button; z-20 stays under the sidebar
      className="fixed inset-x-0 top-0 z-20 flex h-16 items-center justify-center border-b border-border/50 bg-background/90 pl-[68px] pr-3 backdrop-blur motion-safe:animate-in motion-safe:slide-in-from-top lg:left-64 lg:px-3"
    >
      <EventScorebug
        away={away}
        home={home}
        score={{ away: away?.score ?? 0, home: home?.score ?? 0 }}
        period={period}
        clock={clock}
      />
    </div>
  )
}
