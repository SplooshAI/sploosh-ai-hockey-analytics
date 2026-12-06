// Small pictures of what changed. They are illustrations, so they name no team and report no score.
import { goalStarPolygons, type GoalSide } from '@/lib/utils/goal-star'

const TEAM_COLOR = '#006847'

function Star({ side, label }: { side: GoalSide; label: string }) {
  return (
    <span className="z-10 flex flex-col items-center rounded-lg bg-white/90 px-3 py-1 text-xs font-bold text-slate-900">
      <svg viewBox="-22 -22 44 44" className="size-12 motion-safe:animate-[star-pop_2.4s_ease-in-out_infinite]">
        {goalStarPolygons(0, 0, 17, side, TEAM_COLOR)}
      </svg>
      {label}
    </span>
  )
}

const pictures: Record<string, { className: string; picture: React.ReactNode }> = {
  'goal-stars': {
    className: 'gap-8 bg-linear-to-b from-slate-50 to-sky-100',
    picture: (
      <>
        <style>{'@keyframes star-pop { 50% { transform: scale(1.15) rotate(8deg) } }'}</style>
        <span className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-red-300" />
        <Star side="home" label="Home goal" />
        <Star side="away" label="Road goal" />
      </>
    ),
  },
  countdown: {
    className: 'flex-col bg-slate-900',
    picture: (
      <>
        <span className="text-[10px] tracking-widest text-blue-300">PUCK DROP IN</span>
        <span className="font-mono text-3xl font-bold text-white">02:14:37</span>
      </>
    ),
  },
  final: {
    className: 'gap-5 bg-linear-to-r from-red-700 from-50% to-slate-950 to-50% text-lg font-bold text-white',
    picture: (
      <>
        <span>AWAY</span>
        <span className="rounded bg-black/80 px-2 py-1 text-xs">FINAL / OT</span>
        <span>HOME</span>
      </>
    ),
  },
  share: {
    className: 'flex-col gap-1 bg-slate-800 px-4 py-2',
    picture: (
      <>
        <span className="relative w-3/4 flex-1 rounded-2xl bg-white">
          <span className="absolute inset-y-0 left-1/2 w-0.5 bg-red-300" />
          {['left-[18%] top-[40%] bg-red-800', 'left-[33%] top-[65%] bg-red-800', 'left-[66%] top-[28%] bg-blue-700', 'left-[80%] top-[55%] bg-blue-700'].map((dot) => (
            <span key={dot} className={`absolute size-2 rounded-full ${dot}`} />
          ))}
        </span>
        <span className="self-end text-[10px] font-bold text-white">Sploosh.AI</span>
      </>
    ),
  },
}

export function ReleaseArt({ art }: { art?: string }) {
  const found = art ? pictures[art] : undefined
  if (!found) return null
  return (
    <div data-testid="release-art" data-art={art} aria-hidden="true" className={`relative flex h-24 items-center justify-center overflow-hidden rounded-md ${found.className}`}>
      {found.picture}
    </div>
  )
}
