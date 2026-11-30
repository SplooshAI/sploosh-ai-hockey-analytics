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

/** Whole days, hours, minutes, and seconds left, leaving out days once there are none */
export function countdownParts(ms: number): { label: string; value: number }[] {
  const total = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(total / 86_400)
  const parts = [
    { label: 'days', value: days },
    { label: 'hrs', value: Math.floor((total % 86_400) / 3600) },
    { label: 'min', value: Math.floor((total % 3600) / 60) },
    { label: 'sec', value: total % 60 },
  ]
  return days ? parts : parts.slice(1)
}

/** A game that has not started: how long until it does, and when, in the visitor's own time */
export function PuckDrop({ startTimeUTC }: { startTimeUTC?: string }) {
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const start = new Date(startTimeUTC ?? '')
  const known = now !== null && !Number.isNaN(start.getTime())

  const counting = known && start.getTime() > now

  return (
    <div data-testid="puck-drop" className="flex flex-col items-center gap-2 py-2 text-center">
      {/* The tiles tick every second, so screen readers get the sentence instead */}
      <h3 className={counting ? 'sr-only' : 'text-xl font-semibold'}>
        {!known ? 'Upcoming game' : counting ? `Puck drop in ${timeUntil(start.getTime() - now)}` : 'Puck drop any moment'}
      </h3>
      {counting && (
        <>
          <p aria-hidden className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Puck drop in</p>
          <div aria-hidden data-testid="countdown" className="flex justify-center gap-2">
            {countdownParts(start.getTime() - now).map(({ label, value }) => (
              <div key={label} className="flex w-16 flex-col items-center rounded-lg bg-slate-900 py-2 text-white shadow-sm">
                {/* A new key replays the flip whenever the number changes */}
                <span key={value} className="text-3xl font-black tabular-nums motion-safe:animate-[countdown-tick_0.35s_ease-out]">
                  {String(value).padStart(2, '0')}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-sky-200">{label}</span>
              </div>
            ))}
          </div>
        </>
      )}
      {known && (
        <p className="text-sm">
          {start.toLocaleString(undefined, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })}
        </p>
      )}
      <p className="text-xs text-muted-foreground">The shot chart and play-by-play appear once it starts.</p>
    </div>
  )
}
