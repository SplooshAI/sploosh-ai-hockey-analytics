import Image from 'next/image'
import { scorebugColors } from '@/components/features/game-header/scorebug'

interface Team {
  abbrev?: string
  logo?: string
  darkLogo?: string
}

interface EventScorebugProps {
  away?: Team
  home?: Team
  score: { away: number; home: number }
  period: string
  /** Time remaining; left out for a shootout */
  clock?: string
  /** A short line under each abbreviation, such as shots on goal or the team record */
  notes?: { away?: string; home?: string }
}

function Side({ team, score, color, note, reverse }: { team?: Team; score: number; color: string; note?: string; reverse?: boolean }) {
  const logo = team?.logo || team?.darkLogo
  return (
    <div className={`flex items-center gap-1.5 px-2 py-1 ${reverse ? 'flex-row-reverse' : ''}`} style={{ backgroundColor: color }}>
      {logo && (
        <span className="relative hidden h-7 w-7 shrink-0 rounded-full bg-white min-[360px]:block">
          <Image src={logo} alt="" fill className="object-contain p-0.5" />
        </span>
      )}
      <span className="flex flex-col items-center leading-tight [text-shadow:0_1px_2px_rgb(0_0_0/0.8)]">
        <span className="text-xs font-bold">{team?.abbrev}</span>
        {note && <span className="whitespace-nowrap text-[10px] font-semibold">{note}</span>}
      </span>
      <span className="text-xl font-black tabular-nums [text-shadow:0_1px_2px_rgb(0_0_0/0.8)]">{score}</span>
    </div>
  )
}

/** The score as it stood at a play, with the period and time remaining */
export function EventScorebug({ away, home, score, period, clock, notes }: EventScorebugProps) {
  const colors = scorebugColors(away?.abbrev, home?.abbrev)
  return (
    <div
      role="group"
      aria-label={`${away?.abbrev} ${score.away}${notes?.away ? ` (${notes.away})` : ''}, ${home?.abbrev} ${score.home}${notes?.home ? ` (${notes.home})` : ''}, ${period}${clock ? `, ${clock} remaining` : ''}`}
      className="inline-flex max-w-full items-stretch overflow-hidden rounded-lg text-white shadow-sm"
    >
      <Side team={away} score={score.away} color={colors.away} note={notes?.away} />
      <div className="flex min-w-16 flex-col items-center justify-center bg-slate-950 px-2 leading-tight">
        <span className="whitespace-nowrap text-[10px] font-bold uppercase text-sky-200">{period}</span>
        {clock && <span className="text-sm font-extrabold tabular-nums">{clock}</span>}
      </div>
      <Side team={home} score={score.home} color={colors.home} note={notes?.home} reverse />
    </div>
  )
}
