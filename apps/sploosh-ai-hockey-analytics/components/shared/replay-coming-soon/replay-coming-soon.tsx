import { Clock } from 'lucide-react'

/** Stands where the replay button will be, so a fresh goal does not look like it is missing something */
export function ReplayComingSoon({ className = '' }: { className?: string }) {
  return (
    <p data-testid="replay-pending" className={`flex min-h-11 items-center gap-2 text-sm font-medium ${className}`}>
      <Clock className="h-4 w-4 shrink-0 motion-safe:animate-pulse" aria-hidden="true" />
      Replay coming soon from the NHL
    </p>
  )
}
