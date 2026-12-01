import type { Release } from '@/lib/releases'

const SHOWN = 3

/** The first few changes by name, then how many more */
export function ChangeList({ changes, className = '' }: { changes: Release[]; className?: string }) {
  if (!changes.length) return null
  return (
    <ul data-testid="change-list" className={`w-full space-y-0.5 text-left text-xs ${className}`}>
      {changes.slice(0, SHOWN).map((change) => (
        <li key={change.id} className="flex gap-1.5">
          <span aria-hidden>•</span>
          <span>{change.title}</span>
        </li>
      ))}
      {changes.length > SHOWN && <li className="pl-3 opacity-80">and {changes.length - SHOWN} more</li>}
    </ul>
  )
}
