'use client'

import { useEffect, useState } from 'react'

/** `2 days, 3 hours`, `3 hours, 5 minutes`, or `5 minutes` */
export function timeUntil(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60_000))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const unit = (n: number, name: string) => (n ? `${n} ${name}${n === 1 ? '' : 's'}` : '')
  const parts = days ? [unit(days, 'day'), unit(hours, 'hour')] : [unit(hours, 'hour'), unit(minutes % 60, 'minute')]
  return parts.filter(Boolean).join(', ')
}

/** A game that has not started: how long until it does, and when, in the visitor's own time */
export function PuckDrop({ startTimeUTC }: { startTimeUTC?: string }) {
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const start = new Date(startTimeUTC ?? '')
  const known = now !== null && !Number.isNaN(start.getTime())

  return (
    <div data-testid="puck-drop" className="space-y-1 py-2 text-center">
      <h3 className="text-xl font-semibold">
        {!known ? 'Upcoming game' : start.getTime() > now ? `Puck drop in ${timeUntil(start.getTime() - now)}` : 'Puck drop any moment'}
      </h3>
      {known && (
        <p className="text-sm">
          {start.toLocaleString(undefined, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })}
        </p>
      )}
      <p className="text-sm text-muted-foreground">The shot chart and play-by-play appear once it starts.</p>
    </div>
  )
}
