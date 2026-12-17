'use client'

import React from 'react'
import Image from 'next/image'
import { useSectionView } from '@/components/shared/analytics'
import { goalieClock, goaliesInNet, type GoalieLine, type GoalieTime } from '@/lib/utils/goalies'
import type { GoalieStatsAnswer } from '@/lib/utils/goalie-stats'
import { previewGoalies, startersFromBoxscore, type Preview } from './goalie-preview'
import { GameFigures, SeasonFigures } from './goalie-stats'
import { useGoalieShifts } from './use-goalie-shifts'
import { useGoalieStats } from './use-goalie-stats'

/** A goalie coming on: the period and clock as the sidebar shows them, then the time elapsed */
function Change({ label, at, gameData }: { label: string; at: GoalieTime; gameData: any }) {
  return (
    <p className="text-xs tabular-nums text-muted-foreground">
      <span className="block">{label}{at.firstShot ? ', first shot' : ''}: {goalieClock(at, gameData.gameType)}</span>
      <span className="block">{at.time} elapsed</span>
    </p>
  )
}

function TeamCard({ team, children }: { team: any; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg bg-muted/50 p-3">
      <ol aria-label={`${team?.abbrev} goalies`} className="space-y-4">{children}</ol>
    </div>
  )
}

/** The logo and the headshot share a size, a little smaller on the narrowest phones */
const PICTURE = 'h-10 w-10 shrink-0 min-[360px]:h-12 min-[360px]:w-12'

/** The team on the left, once per card beside its first goalie, and the goalie on the right */
function GoalieRow({ team, headshot, name, children }: { team?: any; headshot?: string; name: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      {team && (
        <div className="flex shrink-0 items-center gap-1.5 min-[360px]:gap-3">
          {team.logo && <Image src={team.logo} alt="" width={48} height={48} unoptimized className={`${PICTURE} object-contain`} />}
          <h3 className="font-bold uppercase leading-tight">{team.abbrev}</h3>
        </div>
      )}
      <div className="ml-auto flex min-w-0 items-center gap-1.5 text-right min-[360px]:gap-3">
        <div className="min-w-0">
          <p className="wrap-break-word font-bold leading-tight">{name}</p>
          {children}
        </div>
        {headshot && <Image src={headshot} alt="" width={48} height={48} unoptimized className={`${PICTURE} rounded-full border-2 border-border bg-background object-cover`} />}
      </div>
    </div>
  )
}

function TeamGoalies({ team, goalies, gameData, stats }: { team: any; goalies: GoalieLine[]; gameData: any; stats: GoalieStatsAnswer }) {
  const final = gameData.gameState === 'OFF' || gameData.gameState === 'FINAL'
  return (
    <TeamCard team={team}>
      {goalies.map((goalie, index) => {
        const { game, season } = stats.goalies[goalie.playerId] ?? {}
        // The box score's count, so the figures add up. The plays' until it arrives
        const thisGame = game ?? { saves: goalie.saves, shots: goalie.shotsAgainst, goalsAgainst: goalie.shotsAgainst - goalie.saves }
        return (
          <li key={goalie.playerId} className="space-y-1.5">
            <GoalieRow team={index === 0 ? team : undefined} headshot={goalie.headshot} name={goalie.name}>
              {!goalie.cameIn && <p className="text-xs text-muted-foreground">Starter</p>}
            </GoalieRow>
            {/* Under the row, where the times have the card's full width */}
            {goalie.cameIn && <Change label="In relief" at={goalie.cameIn} gameData={gameData} />}
            {goalie.returned.map((at) => <Change key={`${at.period}-${at.time}`} label="Back in" at={at} gameData={gameData} />)}
            <GameFigures stats={thisGame} final={final} alone={goalies.length === 1} />
            {season && <SeasonFigures stats={season} season={stats.season} gameType={stats.gameType} />}
          </li>
        )
      })}
    </TeamCard>
  )
}

/** Before the first shot: each team's goalies and how their seasons are going */
function TeamPreview({ team, goalies, preview }: { team: any; goalies: Preview['away']; preview: Preview }) {
  return (
    <TeamCard team={team}>
      {goalies.map((goalie, index) => (
        <li key={goalie.playerId} className="space-y-1.5">
          <GoalieRow team={index === 0 ? team : undefined} headshot={goalie.headshot} name={goalie.name} />
          <SeasonFigures stats={goalie.season} season={preview.season} gameType={preview.gameType} />
        </li>
      ))}
    </TeamCard>
  )
}

/**
 * Both teams' starting goalies, and who replaced them. Before the first shot, the box score's starters,
 * or before that each team's goalies for the season. Draws nothing when none of these are known
 */
export function GoaliesInNet({ gameData, gameCenterData, className = '' }: { gameData: any; gameCenterData?: any; className?: string }) {
  const shifts = useGoalieShifts(gameData?.id, gameData?.plays?.length ?? 0)
  const stats = useGoalieStats(gameData?.id, `${gameData?.plays?.length ?? 0} ${gameData?.gameState}`)
  const inNet = goaliesInNet(gameData, shifts)
  const { away, home } = inNet.away.length || inNet.home.length ? inNet : startersFromBoxscore(gameData, stats)
  const preview = away.length || home.length ? undefined : previewGoalies(gameData, gameCenterData)
  const ref = useSectionView<HTMLDivElement>('goalies', gameData)
  if (!away.length && !home.length && !preview) return null

  return (
    <section ref={ref} aria-labelledby="goalies-heading" className={className}>
      <h2 id="goalies-heading" className="mb-3 text-2xl font-bold">
        <span aria-hidden="true">🥅 </span>Goalies
      </h2>
      {preview && <p className="mb-3 text-sm text-muted-foreground">Starters show once the NHL names them.</p>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {preview ? (
          <>
            <TeamPreview team={gameData.awayTeam} goalies={preview.away} preview={preview} />
            <TeamPreview team={gameData.homeTeam} goalies={preview.home} preview={preview} />
          </>
        ) : (
          <>
            <TeamGoalies team={gameData.awayTeam} goalies={away} gameData={gameData} stats={stats} />
            <TeamGoalies team={gameData.homeTeam} goalies={home} gameData={gameData} stats={stats} />
          </>
        )}
      </div>
    </section>
  )
}
