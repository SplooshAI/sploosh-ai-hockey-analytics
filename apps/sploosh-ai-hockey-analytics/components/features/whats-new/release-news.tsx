// The biggest recent change up front with its picture, then everything else as short rows by date
import type { Release } from '@/lib/releases'
import { ReleaseArt } from './release-art'
import { TryButton } from './try-button'

const day = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })

export function ReleaseNews({ releases }: { releases: Release[] }) {
  const featured = releases.find((item) => item.art && item.try)
  const rest = releases.filter((item) => item !== featured)
  const dates = [...new Set(rest.map((item) => item.date))]
  return (
    <div id="news" className="flex flex-col gap-4">
      {featured && (
        <article aria-label="Featured change" className="flex flex-col gap-3 rounded-lg border-2 border-[#236CDB] bg-card p-4 shadow-xs">
          <p className="text-sm text-muted-foreground">{day(featured.date)}</p>
          <ReleaseArt art={featured.art} />
          <h2 className="text-lg font-semibold">{featured.title}</h2>
          <p className="text-sm text-muted-foreground">{featured.detail}</p>
          <TryButton release={featured} />
        </article>
      )}
      {dates.map((date) => (
        <section key={date}>
          <h2 className="text-xs font-bold uppercase text-[#236CDB]">{date === featured?.date ? `Also on ${day(date)}` : day(date)}</h2>
          <ul>
            {rest.filter((item) => item.date === date).map((item) => (
              <li key={item.id} className="border-b border-border/50">
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                    <h3>{item.title}</h3>
                    <span aria-hidden="true" className="text-xl text-[#236CDB] transition-transform group-open:rotate-90">›</span>
                  </summary>
                  <div className="flex flex-col gap-3 pb-4">
                    <ReleaseArt art={item.art} />
                    <p className="text-sm text-muted-foreground">{item.detail}</p>
                    <TryButton release={item} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
