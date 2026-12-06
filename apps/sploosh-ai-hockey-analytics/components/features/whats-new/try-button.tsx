'use client'

import Link from 'next/link'
import { captureWhatsNewTry } from '@/lib/analytics'
import type { Release } from '@/lib/releases'

/** Takes the reader to the change they just read about */
export function TryButton({ release }: { release: Release }) {
  if (!release.try) return null
  return (
    <Link href={release.try.href} onClick={() => captureWhatsNewTry(release.id)} className="inline-flex min-h-11 items-center self-start rounded-md bg-[#236CDB] px-4 text-sm font-bold text-white">
      {release.try.label}
    </Link>
  )
}
