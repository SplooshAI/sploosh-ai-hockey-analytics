'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { captureWelcomeBack } from '@/lib/analytics'
import { currentVisit } from '@/lib/visits'
import { markNewsSeen, readSeenNews, releases, unseenReleases, type Release } from '@/lib/releases'
import { ChangeList } from '@/components/shared/update-notice/change-list'
import { NewsDelivery } from './news-delivery'

export function MarkNewsSeen() {
  useEffect(() => markNewsSeen(), [])
  return null
}

/** A small treat for someone who has been here before and has not seen the latest news */
export function WelcomeBack() {
  const [unseen, setUnseen] = useState<Release[]>([])

  useEffect(() => {
    let seen: string | null = null
    try {
      seen = readSeenNews()
    } catch {
      return
    }
    const { returning, sinceLast } = currentVisit()
    const missed = seen === releases[0]?.id ? [] : unseenReleases(seen)
    if (!returning || sinceLast === 'same day' || !missed.length) return
    setUnseen(missed)
    captureWelcomeBack('shown')
  }, [])

  if (!unseen.length) return null

  const close = (action: 'opened' | 'dismissed') => {
    markNewsSeen()
    setUnseen([])
    captureWelcomeBack(action)
  }

  return (
    <aside aria-label="Welcome back" className="mb-4 mt-14 flex flex-col items-start gap-3 rounded-lg bg-[#236CDB] px-4 py-3 text-white sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2 lg:mt-0">
      <div className="w-full min-w-0 sm:flex-1">
        <p className="text-sm font-semibold">Welcome back! New since your last visit:</p>
        <ChangeList changes={unseen} className="news-headlines mt-0.5" />
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <Link href="/whats-new" onClick={() => close('opened')} className="inline-flex min-h-11 items-center rounded-md bg-white px-3 text-sm font-bold text-slate-900">
          See what&apos;s new
        </Link>
        <button type="button" onClick={() => close('dismissed')} className="min-h-11 rounded-md px-3 text-sm underline">
          Later
        </button>
      </div>
      <NewsDelivery className="sm:basis-full" />
    </aside>
  )
}
