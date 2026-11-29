'use client'
// Shown while the signup form loads: a Zamboni floods the ice and Kraken Bear follows it across.
// The bear is an original drawing in a hoodie of Kraken colors, with no team logo.

import Image from 'next/image'

/** One crossing with a pause at center ice, long enough to meet the bear */
export const RINK_CROSSING_MS = 5000

function KrakenBear() {
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true" className="h-full w-auto">
      <defs>
        <radialGradient id="kb-fur" cx="42%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#3b3b41" />
          <stop offset="55%" stopColor="#1b1b20" />
          <stop offset="100%" stopColor="#08080a" />
        </radialGradient>
        <radialGradient id="kb-muzzle" cx="45%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#e3bd8d" />
          <stop offset="70%" stopColor="#bd8e5d" />
          <stop offset="100%" stopColor="#8f6740" />
        </radialGradient>
        <radialGradient id="kb-eye" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#8a5326" />
          <stop offset="60%" stopColor="#3a1f0c" />
          <stop offset="100%" stopColor="#120903" />
        </radialGradient>
        <linearGradient id="kb-hoodie" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#d5dde6" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="146" rx="34" ry="3.5" fill="#0f172a" opacity="0.18" />
      {/* Legs and feet */}
      <path d="M36 108 q-6 20 -4 30 q8 8 22 3 l3-30z M84 108 q6 20 4 30 q-8 8 -22 3 l-3-30z" fill="url(#kb-fur)" />
      <ellipse cx="42" cy="140" rx="13" ry="6" fill="url(#kb-fur)" />
      <ellipse cx="78" cy="140" rx="13" ry="6" fill="url(#kb-fur)" />
      {/* Paws */}
      <ellipse cx="21" cy="108" rx="9" ry="11" fill="url(#kb-fur)" transform="rotate(18 21 108)" />
      <ellipse cx="99" cy="108" rx="9" ry="11" fill="url(#kb-fur)" transform="rotate(-18 99 108)" />
      {/* Hoodie: sleeves, body, cuffs, pocket */}
      <path d="M34 72 q-18 8 -20 32 l14 5 q4-16 12-22z M86 72 q18 8 20 32 l-14 5 q-4-16 -12-22z" fill="url(#kb-hoodie)" stroke="#b6c2cf" strokeWidth="1" />
      <path d="M36 68 q24 -8 48 0 q8 22 5 46 q-29 9 -58 0 q-3-24 5-46z" fill="url(#kb-hoodie)" stroke="#b6c2cf" strokeWidth="1" />
      <path d="M31 111 q29 9 58 0 l-1 8 q-28 8 -56 0z" fill="#001628" />
      <path d="M31.5 114 q28.5 8.5 57 0" fill="none" stroke="#99D9D9" strokeWidth="1.8" />
      <path d="M46 94 q14 4 28 0 l4 15 q-18 5 -36 0z" fill="none" stroke="#b6c2cf" strokeWidth="1.2" />
      {/* Kraken color bands across the chest */}
      <path d="M35 81 q25 7 50 0" fill="none" stroke="#001628" strokeWidth="5" />
      <path d="M35 86.5 q25 7 50 0" fill="none" stroke="#99D9D9" strokeWidth="2.6" />
      {/* Hood and drawstrings */}
      <path d="M33 64 q27 24 54 0 q2 8 -6 13 q-21 14 -42 0 q-8-5 -6-13z" fill="url(#kb-hoodie)" stroke="#b6c2cf" strokeWidth="1" />
      <path d="M51 79 q-2 9 0 17 M69 79 q2 9 0 17" fill="none" stroke="#d9c9a8" strokeWidth="2" strokeLinecap="round" />
      <path d="M49 96 h4 v5 h-4z M67 96 h4 v5 h-4z" fill="#c9b48c" />
      {/* Ears */}
      <circle cx="30" cy="19" r="13" fill="url(#kb-fur)" />
      <circle cx="90" cy="19" r="13" fill="url(#kb-fur)" />
      <circle cx="31" cy="20" r="6.5" fill="#2c2a2e" />
      <circle cx="89" cy="20" r="6.5" fill="#2c2a2e" />
      {/* Head with a soft furry edge */}
      <path d="M60 8 c22 0 36 15 36 35 c0 5 3 7 1 10 c-3 14 -18 24 -37 24 s-34 -10 -37 -24 c-2 -3 1 -5 1 -10 c0 -20 14 -35 36 -35z" fill="url(#kb-fur)" />
      <path d="M36 22 q6 -6 12 -8 M72 14 q8 3 13 9 M27 50 q-1 6 2 10 M93 50 q1 6 -2 10" fill="none" stroke="#55545c" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
      {/* Eyes */}
      <circle cx="43" cy="37" r="5.2" fill="url(#kb-eye)" />
      <circle cx="77" cy="37" r="5.2" fill="url(#kb-eye)" />
      <circle cx="41.3" cy="35.2" r="1.5" fill="#fff" />
      <circle cx="75.3" cy="35.2" r="1.5" fill="#fff" />
      {/* Muzzle, nose, mouth */}
      <ellipse cx="60" cy="56" rx="19" ry="15.5" fill="url(#kb-muzzle)" />
      <path d="M51 47 q9 -5 18 0 q1 6 -9 10 q-10 -4 -9 -10z" fill="#0b0b0d" />
      <ellipse cx="56.5" cy="47.5" rx="3" ry="1.4" fill="#fff" opacity="0.45" />
      <path d="M60 57 v6 M50 62 q5 5 10 1 q5 4 10 -1" fill="none" stroke="#2a1a0e" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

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
      <div aria-hidden="true" className="relative h-32 w-full max-w-xs overflow-hidden rounded-[2rem] border-2 border-slate-300 bg-gradient-to-b from-white to-sky-100">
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
