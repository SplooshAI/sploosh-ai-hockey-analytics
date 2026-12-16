'use client'

import React, { useMemo } from 'react'
import Image from 'next/image'
import { useSectionView } from '@/components/shared/analytics'
import { formatPeriodLabel } from '@/lib/utils/formatters'
import { goaliesInNet, type GoalieLine, type GoalieTime } from '@/lib/utils/goalies'

function TeamGoalies({ team, goalies, gameData }: { team: any; goalies: GoalieLine[]; gameData: any }) {
  const when = ({ period, time }: GoalieTime) => `${formatPeriodLabel(period, gameData)} ${time}`
  return (
    <div className="min-w-0 rounded-lg bg-muted/50 p-3">
      <div className="mb-2 flex items-center gap-2">
        {team?.logo && <Image src={team.logo} alt="" width={24} height={24} unoptimized className="h-6 w-6 object-contain" />}
        <h3 className="text-sm font-bold uppercase tracking-wide">{team?.abbrev}</h3>
      </div>
      <ol aria-label={`${team?.abbrev} goalies`} className="space-y-3">
        {goalies.map((goalie) => (
          <li key={goalie.playerId} className="flex items-center gap-3">
            {goalie.headshot && (
              <Image src={goalie.headshot} alt="" width={48} height={48} unoptimized className="h-12 w-12 shrink-0 rounded-full border-2 border-border bg-background object-cover" />
            )}
            <div className="min-w-0">
              <p className="wrap-break-word font-bold leading-tight">{goalie.name}</p>
              <p className="text-xs text-muted-foreground">
                {goalie.cameIn ? `In relief, ${when(goalie.cameIn)}` : 'Starter'}
                {goalie.returned.map((time) => `, back in ${when(time)}`).join('')}
              </p>
              <p className="text-xs font-medium tabular-nums">{goalie.saves} of {goalie.shotsAgainst} saved</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Both teams' starting goalies, and who replaced them. Draws nothing before the first attempt */
export function GoaliesInNet({ gameData, className = '' }: { gameData: any; className?: string }) {
  const { away, home } = useMemo(() => goaliesInNet(gameData), [gameData])
  const ref = useSectionView<HTMLDivElement>('goalies', gameData)
  if (!away.length && !home.length) return null

  return (
    <section ref={ref} aria-labelledby="goalies-heading" className={className}>
      <h2 id="goalies-heading" className="mb-3 text-2xl font-bold">In net</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TeamGoalies team={gameData.awayTeam} goalies={away} gameData={gameData} />
        <TeamGoalies team={gameData.homeTeam} goalies={home} gameData={gameData} />
      </div>
    </section>
  )
}
