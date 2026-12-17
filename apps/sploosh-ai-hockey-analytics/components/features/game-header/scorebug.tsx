'use client'
import { SITE } from '@/lib/constants'
import Image from 'next/image'
import { useState } from 'react'
import { rankExplanation } from '@/lib/utils/standings'
import { scorebugColors, splitScorebugBackground } from '@/lib/utils/scorebug-style'

export { scorebugColors } from '@/lib/utils/scorebug-style'

interface ScorebugTeam {
  abbrev: string
  logo?: string
  score?: number
  sog?: number
  record?: string
  /** Standings line such as "3rd in Pacific, 5th in West"; shown under the record when present. */
  rank?: string
}

export type ScorebugVariant = 'keeper' | 'split' | 'marquee' | 'poster' | 'neon' | 'jumbotron' | 'frost' | 'ticker'

interface ScorebugProps {
  variant?: ScorebugVariant
  awayTeam?: ScorebugTeam
  homeTeam?: ScorebugTeam
  status: string
  statusClass: string
  showSog: boolean
  /** Arena and city line shown along the bottom of the panel. */
  venue?: string
  venueCity?: string
  /** Compact card for the sidebar: no Sploosh.AI badge or ribbon, fixed small sizes. */
  compact?: boolean
  /** Ring for special-event and neutral-site games: true for amber, or a color for an event theme. */
  highlight?: boolean | string
}

const TeamEnd: React.FC<{ team?: ScorebugTeam; fallback: string; showSog: boolean; compact?: boolean; reserveTeamDetails?: boolean; side?: 'away' | 'home' }> = ({ team, fallback, showSog, compact, reserveTeamDetails, side = 'away' }) => {
  const [logoError, setLogoError] = useState(false)
  const abbrev = team?.abbrev || fallback
  const recordSpace = showSog ? 'min-h-[2.5em] min-[360px]:min-h-[1.25em]' : 'min-h-[1.25em]'
  return (
    // The full-size bug sets the logo beside the name and numbers from sm up, mirrored for the home side, to save height
    <div className={`flex min-w-0 flex-col items-center ${compact ? 'gap-1' : `gap-0.5 sm:items-start sm:gap-3 ${side === 'home' ? 'sm:flex-row-reverse sm:text-right' : 'sm:flex-row sm:text-left'}`}`}>
      <div className={`relative shrink-0 rounded-full bg-white p-1.5 shadow-md ${compact ? 'h-10 w-10' : 'h-10 w-10 min-[360px]:h-12 min-[360px]:w-12'}`}>
        {team?.logo && !logoError ? (
          <Image src={team.logo} alt={abbrev} fill className="object-contain p-1.5" onError={() => setLogoError(true)} />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-xs font-bold text-slate-700">{abbrev}</span>
        )}
      </div>
      <div className={`flex min-w-0 flex-col items-center ${compact ? 'gap-1' : `gap-0.5 sm:gap-0 ${side === 'home' ? 'sm:items-end' : 'sm:items-start'}`}`}>
      <span className={`text-sm font-bold tracking-wide ${compact ? '' : 'sm:text-base'}`}>{abbrev}</span>
      <span className={`flex flex-col items-center gap-0 whitespace-nowrap text-[11px] leading-tight opacity-70 min-[360px]:flex-row min-[360px]:gap-1 ${reserveTeamDetails ? recordSpace : ''}`}>
        {showSog && <span>{team?.sog ?? 0} SOG</span>}
        {showSog && team?.record && <span aria-hidden className="hidden min-[360px]:inline">·</span>}
        {team?.record && <span>{team.record}</span>}
      </span>
      {/* Records and standings can arrive after the score. Keep their rows in the layout. */}
      {reserveTeamDetails ? (
        <div className="flex min-h-[3.75em] max-w-full flex-col items-center text-[10px] sm:min-h-[2.5em] sm:text-[11px] lg:min-h-[1.25em]">
          {team?.rank && <RankLine rank={team.rank} />}
        </div>
      ) : team?.rank && <RankLine rank={team.rank} />}
      </div>
    </div>
  )
}

/**
 * Broadcast-style scorebug with several looks. 'keeper' is the chosen direction: a panel tinted
 * with both teams' colors, a Sploosh.AI badge at top center, bold scores and a status plate.
 * The other variants are explorations shown on the scorebug lab page.
 */
export const Scorebug: React.FC<ScorebugProps> = ({ variant = 'keeper', awayTeam, homeTeam, status, statusClass, showSog, venue, venueCity, compact, highlight }) => {
  const { away, home } = scorebugColors(awayTeam?.abbrev, homeTeam?.abbrev)
  const stripes = 'repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0 2px, transparent 2px 28px)'
  const isFinal = status.toLowerCase().startsWith('final')
  const isLive = statusClass.includes('text-green-500')
  const awayScore = awayTeam?.score ?? 0
  const homeScore = homeTeam?.score ?? 0
  const dim = (mine: number, theirs: number) => (isFinal && mine < theirs ? 'opacity-55' : '')
  const plateClass = (extra: string) => `${extra} ${statusClass.replace('text-muted-foreground', 'text-white')}`

  if (variant === 'ticker') {
    return (
      <div
        data-testid="scorebug"
        data-variant="ticker"
        className="flex w-full items-center justify-between gap-2 rounded-full border border-white/15 px-4 py-1.5 text-white shadow-sm"
        style={{ background: `linear-gradient(90deg, ${away}cc, #0b1220 50%, ${home}cc)` }}
      >
        <span className="text-sm font-black">{awayTeam?.abbrev}</span>
        <span className="text-2xl font-black tabular-nums">{awayTeam?.score ?? 0}</span>
        <span className="text-[10px] font-bold uppercase tracking-widest text-white/90">{status}</span>
        <span className="text-2xl font-black tabular-nums">{homeTeam?.score ?? 0}</span>
        <span className="text-sm font-black">{homeTeam?.abbrev}</span>
      </div>
    )
  }

  const looks: Record<Exclude<ScorebugVariant, 'ticker'>, { box: string; style: React.CSSProperties; num: string; plate: string; badge: boolean | 'ribbon'; watermark: boolean; logoWatermark?: boolean; cream?: boolean }> = {
    keeper: {
      box: 'border border-white/15 text-white shadow-lg',
      style: { background: `${stripes}, linear-gradient(105deg, ${away}cc 0%, #0b1220 48%, #0b1220 52%, ${home}cc 100%)` },
      num: 'text-5xl font-black sm:text-6xl drop-shadow-sm',
      plate: plateClass('rounded-md border border-white/30 bg-black/50'),
      badge: true,
      watermark: false,
    },
    jumbotron: {
      box: 'border-2 border-zinc-700 bg-black text-amber-300 shadow-lg',
      style: { backgroundImage: 'radial-gradient(rgba(251,191,36,0.18) 1px, transparent 1px)', backgroundSize: '6px 6px' },
      num: 'font-mono text-5xl font-black sm:text-6xl [text-shadow:0_0_14px_rgba(251,191,36,0.85)]',
      plate: 'rounded border border-amber-400/60 bg-black px-2 py-1 font-mono text-amber-300',
      badge: true,
      watermark: false,
    },
    frost: {
      box: 'border border-sky-200 bg-linear-to-b from-white to-sky-100 text-slate-900 shadow-md',
      style: { boxShadow: `inset 8px 0 0 ${away}, inset -8px 0 0 ${home}` },
      num: 'text-5xl font-black text-slate-900 sm:text-6xl',
      plate: 'rounded-full border border-sky-300 bg-white font-semibold text-slate-700',
      badge: true,
      watermark: false,
    },
    split: {
      // Straight seam on narrow screens so the slash never cuts through the scores; diagonal from sm up
      box: 'border border-white/20 text-white shadow-lg bg-[linear-gradient(90deg,var(--away)_0%,var(--away)_49.5%,#f8fafc_49.5%,#f8fafc_50.5%,var(--home)_50.5%,var(--home)_100%)] sm:bg-none sm:bg-[var(--away)]',
      style: { '--away': away, '--home': home } as React.CSSProperties,
      num: 'text-4xl font-black min-[360px]:text-5xl drop-shadow-lg',
      plate: plateClass('rounded-md border border-white/40 bg-black/60'),
      badge: 'ribbon',
      watermark: true,
    },
    marquee: {
      box: 'border-4 border-dotted border-amber-300 text-amber-50 shadow-[0_0_24px_rgba(251,191,36,0.35)]',
      style: { background: 'radial-gradient(ellipse at center, #5b1220 0%, #2a0a12 75%)' },
      num: 'font-serif text-5xl font-black text-amber-300 sm:text-6xl [text-shadow:0_2px_0_#7c2d12]',
      plate: 'rounded-sm border-y-2 border-amber-300 bg-amber-300/10 font-serif text-amber-200',
      badge: true,
      watermark: false,
    },
    poster: {
      box: 'border border-white/20 text-white shadow-xl',
      style: { background: `linear-gradient(180deg, rgba(11,18,32,0.35), rgba(11,18,32,0.9)), linear-gradient(105deg, ${away} 0%, ${home} 100%)` },
      num: 'text-6xl font-black sm:text-7xl drop-shadow-lg',
      plate: plateClass('rounded-full border border-white/40 bg-black/50'),
      badge: true,
      watermark: false,
      logoWatermark: true,
    },
    neon: {
      box: 'border border-white/10 bg-slate-950 text-white',
      style: { boxShadow: `-10px 0 28px -8px ${away}, 10px 0 28px -8px ${home}, inset 0 0 0 1px rgba(255,255,255,0.08)` },
      num: 'text-5xl font-black sm:text-6xl [text-shadow:0_0_16px_rgba(255,255,255,0.7)]',
      plate: plateClass('rounded-md border border-white/30 bg-white/5'),
      badge: true,
      watermark: false,
    },
  }
  const venuePlate = (venue || venueCity) && (
    <div data-testid="scorebug-venue" className={`relative mx-auto mt-2 flex w-fit max-w-full flex-col items-center gap-0.5 rounded-lg bg-slate-950/90 px-3 py-1 text-center text-white ${compact ? '' : 'min-[360px]:flex-row min-[360px]:flex-wrap min-[360px]:justify-center min-[360px]:gap-x-2 min-[360px]:gap-y-0'}`}>
      {venue && <span className={compact ? 'text-xs font-semibold leading-tight' : 'text-sm font-semibold leading-tight sm:text-base'}>{venue}</span>}
      {venueCity && <span className={compact ? 'text-[11px] leading-tight text-slate-200' : 'text-xs leading-tight text-slate-200 sm:text-sm'}>{venueCity}</span>}
    </div>
  )

  if (compact) {
    return (
      <div
        data-testid="scorebug"
        data-variant="card"
        className={`relative w-full rounded-xl border border-white/20 px-2 py-2.5 text-white shadow-sm ${highlight === true ? 'ring-2 ring-amber-500' : highlight ? 'ring-2' : ''}`}
        style={{ ...(typeof highlight === 'string' ? ({ '--tw-ring-color': highlight } as React.CSSProperties) : {}), background: splitScorebugBackground(away, home) }}
      >
        <div className="grid grid-cols-2 items-start gap-x-4 gap-y-2">
          <div className="flex items-start justify-end gap-2">
            <TeamEnd team={awayTeam} fallback="Away" showSog={showSog} compact />
            <span className={`flex h-10 items-center text-4xl font-black leading-none tabular-nums drop-shadow-lg ${dim(awayScore, homeScore)}`}>{awayScore}</span>
          </div>
          <div className="flex items-start justify-start gap-2">
            <span className={`flex h-10 items-center text-4xl font-black leading-none tabular-nums drop-shadow-lg ${dim(homeScore, awayScore)}`}>{homeScore}</span>
            <TeamEnd team={homeTeam} fallback="Home" showSog={showSog} compact />
          </div>
          <div className={`col-span-2 justify-self-center whitespace-nowrap rounded-md border border-white/30 bg-black/50 px-3 py-1 text-center text-[11px] font-bold uppercase tracking-widest ${statusClass.replace('text-muted-foreground', 'text-white')}`}>
            {isLive && <span aria-hidden className="mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-green-400 align-middle" />}
            {status}
          </div>
        </div>
        {venuePlate}
      </div>
    )
  }

  const look = looks[variant]

  return (
    <div
      data-testid="scorebug"
      data-variant={variant}
      className={`relative w-full overflow-visible rounded-2xl px-3 sm:px-6 ${look.badge === 'ribbon' ? 'mt-2 pb-10 pt-3' : 'mt-9 pb-3 pt-14'} ${look.box}`}
      style={look.style}
    >
      {/* The slanted divide turns about the middle of the status plate, so it crosses the plate at every width and height */}
      {variant === 'split' && (
        <div aria-hidden className="pointer-events-none absolute inset-0 hidden overflow-hidden rounded-2xl sm:block">
          <div data-testid="scorebug-divide" className="absolute inset-y-0 left-[calc(50%+2px)] w-full origin-[0_37px] -skew-x-[25deg] border-l-8 border-[#f8fafc] bg-[var(--home)]" />
        </div>
      )}
      {look.watermark && (
        <>
          <span className="pointer-events-none absolute bottom-0 left-3 select-none text-7xl font-black text-white/10 sm:text-8xl">{awayTeam?.abbrev}</span>
          <span className="pointer-events-none absolute bottom-0 right-3 select-none text-7xl font-black text-white/10 sm:text-8xl">{homeTeam?.abbrev}</span>
        </>
      )}
      {look.logoWatermark && (
        <>
          {awayTeam?.logo && <Image src={awayTeam.logo} alt="" width={180} height={180} className="pointer-events-none absolute -left-4 top-1/2 -translate-y-1/2 opacity-20" />}
          {homeTeam?.logo && <Image src={homeTeam.logo} alt="" width={180} height={180} className="pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 opacity-20" />}
        </>
      )}
      {look.badge === 'ribbon' && (
        <div
          data-testid="scorebug-badge"
          className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 rounded-b-2xl bg-black/75 px-1 py-1.5 sm:gap-2"
        >
          <Image src="/sploosh.ai/sploosh-ai-character-transparent.png" alt="" width={24} height={22} className="h-auto w-[18px] sm:w-6" />
          <span className="whitespace-nowrap text-center text-[clamp(10px,3vw,13px)] font-extrabold leading-tight text-white sm:text-sm">{SITE.name}</span>
        </div>
      )}
      {look.badge === true && (
        <div data-testid="scorebug-badge" className="absolute -top-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-0.5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/80 bg-slate-900 shadow-lg sm:h-[72px] sm:w-[72px]">
            <Image src="/sploosh.ai/sploosh-ai-character-transparent.png" alt="Sploosh.AI" width={44} height={40} />
          </div>
          <span className={`text-[11px] font-extrabold uppercase tracking-[0.2em] drop-shadow-sm sm:text-xs ${variant === 'frost' ? 'text-slate-700' : 'text-white'}`}>Sploosh.AI</span>
        </div>
      )}
      <div className="relative grid grid-cols-2 items-start gap-x-6 gap-y-2 sm:grid-cols-[1fr_auto_1fr] sm:gap-4">
        <div className={`items-start gap-2 sm:gap-4 ${variant === 'split' ? 'grid grid-cols-[minmax(0,1fr)_auto]' : 'flex justify-end'}`}>
          <TeamEnd team={awayTeam} fallback="Away" showSog={showSog} reserveTeamDetails={variant === 'split'} />
          <span className={`flex h-10 items-center leading-none tabular-nums min-[360px]:h-12 ${look.num} ${dim(awayScore, homeScore)}`}>{awayScore}</span>
        </div>
        <div className={`col-span-2 row-start-2 justify-self-center whitespace-nowrap px-3 py-1 text-center text-[11px] font-bold uppercase tracking-widest sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:mt-2.5 sm:text-sm ${look.plate}`}>{isLive && <span aria-hidden className="mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-green-400 align-middle" />}{status}</div>
        <div className={`items-start gap-2 sm:gap-4 ${variant === 'split' ? 'grid grid-cols-[auto_minmax(0,1fr)]' : 'flex justify-start'}`}>
          <span className={`flex h-10 items-center leading-none tabular-nums min-[360px]:h-12 ${look.num} ${dim(homeScore, awayScore)}`}>{homeScore}</span>
          <TeamEnd team={homeTeam} fallback="Home" showSog={showSog} reserveTeamDetails={variant === 'split'} side="home" />
        </div>
      </div>
      {venuePlate}
    </div>
  )
}

/**
 * The standings line under the record. When it names a wild card spot it becomes a tap target with a
 * short explanation, because "7th in West (WC2)" is correct but reads wrong at a glance.
 */
function RankLine({ rank }: { rank: string }) {
  const [open, setOpen] = useState(false)
  const note = rankExplanation(rank)
  const base = 'max-w-36 text-balance text-center text-[10px] leading-tight opacity-70 sm:max-w-full sm:text-[11px] sm:[text-align:inherit]'
  if (!note) return <span data-testid="team-rank" className={base}>{rank}</span>
  return (
    <span className="relative flex max-w-full flex-col items-center">
      <button
        type="button"
        data-testid="team-rank"
        aria-expanded={open}
        aria-describedby="wild-card-note"
        title={note}
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setOpen(false)}
        className={`${base} cursor-help underline decoration-dotted underline-offset-2`}
      >
        {rank}
      </button>
      {open && (
        <span
          id="wild-card-note"
          role="tooltip"
          data-testid="wild-card-note"
          className="absolute top-full z-20 mt-1 w-56 rounded-md bg-slate-900 p-2 text-left text-[11px] font-normal leading-snug text-white shadow-lg"
        >
          {note}
        </span>
      )}
    </span>
  )
}
