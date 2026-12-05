'use client'
// Shown while the signup form loads: a Zamboni floods the ice and Kraken Bear follows it across.

import Image from 'next/image'
import { KrakenBear } from './kraken-bear'

/** One crossing with a pause at center ice, long enough to meet the bear */
export const RINK_CROSSING_MS = 5000

export function LoadingRink() {
  return (
    <div role="status" className="flex flex-col items-center gap-3">
      <style>{`
        @keyframes rink-drive {
          0% { left: 0; transform: translateX(-100%) }
          35%, 65% { left: 50%; transform: translateX(-50%) }
          100% { left: 100%; transform: translateX(0) }
        }
        @keyframes rink-hop { 50% { transform: translateY(-4px) rotate(3deg) } }
        .rink-crew { left: 16%; }
        @media (prefers-reduced-motion: no-preference) {
          .rink-crew { animation: rink-drive ${RINK_CROSSING_MS}ms ease-in-out forwards; }
          .rink-bear { animation: rink-hop 0.45s ease-in-out infinite; }
        }
      `}</style>
      <div aria-hidden="true" className="relative h-32 w-full max-w-xs overflow-hidden rounded-4xl border-2 border-slate-300 bg-linear-to-b from-white to-sky-100">
        <div className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-red-300" />
        <div className="rink-crew absolute bottom-1 flex items-end gap-2">
          <span className="rink-bear block h-28"><KrakenBear /></span>
          {/* The artwork faces left */}
          <Image src="/nhl-edge/nhl-edge-zamboni.png" alt="" width={96} height={48} unoptimized priority className="mb-1 h-12 w-24 -scale-x-100" />
        </div>
      </div>
      <p className="text-sm text-slate-600">Flooding the ice for your sign-up form...</p>
    </div>
  )
}
