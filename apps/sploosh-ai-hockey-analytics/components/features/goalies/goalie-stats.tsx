import React from 'react'
import { decisionLabel, goalsAgainstAverage, record, recordLabel, recordSpoken, savePercentage, seasonLabel, type GameStats, type SeasonStats } from '@/lib/utils/goalie-stats'

function Figures({ items }: { items: { label: string; spoken: string; value: string | number }[] }) {
  // The figures share the width by what they hold: a record is much wider than a shutout count
  return (
    <dl className="flex justify-between gap-1 text-center">
      {items.map(({ label, spoken, value }) => (
        <div key={label} className="flex flex-col">
          <dt className="text-[11px] leading-tight text-muted-foreground">
            <abbr title={spoken} className="no-underline">{label}</abbr>
          </dt>
          <dd className="whitespace-nowrap text-sm font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A block of figures under its own heading, with a note at the far end of the heading */
function Block({ heading, note, children }: { heading: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1 border-t border-border pt-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="text-sm font-bold">{heading}</h4>
        {note && <p className="text-xs font-bold">{note}</p>}
      </div>
      {children}
    </div>
  )
}

/** The count comes from the plays until the box score arrives, which adds time in net and the decision */
export type ThisGame = Pick<GameStats, 'saves' | 'shots' | 'goalsAgainst'> & Partial<Pick<GameStats, 'timeInNet' | 'decision'>>

/** This game. `final` adds the decision, which the NHL only settles at the end */
export function GameFigures({ stats, final, alone }: { stats: ThisGame; final: boolean; alone: boolean }) {
  const { saves, shots, goalsAgainst, timeInNet, decision } = stats
  const result = final ? decisionLabel(decision) : undefined
  const shutout = alone && shots > 0 && goalsAgainst === 0 && decision === 'W'
  return (
    <Block heading="This game" note={result && shutout ? `${result}, shutout` : result}>
      <Figures items={[
        { label: 'Shots', spoken: 'Shots faced', value: shots },
        { label: 'Saves', spoken: 'Saves', value: saves },
        { label: 'Goals', spoken: 'Goals against', value: goalsAgainst },
        { label: 'Save %', spoken: 'Save percentage', value: savePercentage(shots ? saves / shots : undefined) },
        ...(timeInNet ? [{ label: 'In net', spoken: 'Time in net', value: timeInNet }] : []),
      ]} />
    </Block>
  )
}

export function SeasonFigures({ stats, season, gameType }: { stats: SeasonStats; season?: number; gameType?: number }) {
  return (
    <Block heading={seasonLabel(season, gameType)}>
      <Figures items={[
        { label: 'GP', spoken: 'Games played', value: stats.gamesPlayed },
        { label: recordLabel(season), spoken: recordSpoken(season), value: record(stats, season) },
        { label: 'Save %', spoken: 'Save percentage', value: savePercentage(stats.savePctg) },
        { label: 'GAA', spoken: 'Goals against average', value: goalsAgainstAverage(stats.goalsAgainstAvg) },
        { label: 'SO', spoken: 'Shutouts', value: stats.shutouts },
      ]} />
    </Block>
  )
}
