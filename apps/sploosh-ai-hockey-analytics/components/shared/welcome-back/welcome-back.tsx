'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { captureWelcomeBack } from '@/lib/analytics'
import { currentVisit } from '@/lib/visits'
import { NEWS_ID } from '@/lib/whats-new'

const SEEN_KEY = 'hockey-news-seen'

function markSeen() {
  try {
    window.localStorage.setItem(SEEN_KEY, NEWS_ID)
  } catch {
    // The greeting may show again
  }
}

export function MarkNewsSeen() {
  useEffect(markSeen, [])
  return null
}

/** A small treat for someone who has been here before and has not seen the latest news */
export function WelcomeBack() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    let seen: string | null = null
    try {
      seen = window.localStorage.getItem(SEEN_KEY)
    } catch {
      return
    }
    const { returning, sinceLast } = currentVisit()
    if (!returning || sinceLast === 'same day' || seen === NEWS_ID) return
    setShow(true)
    captureWelcomeBack('shown')
  }, [])

  if (!show) return null

  const close = (action: 'opened' | 'dismissed') => {
    markSeen()
    setShow(false)
    captureWelcomeBack(action)
  }

  // The left padding on small screens clears the fixed menu button
  return (
    <aside aria-label="Welcome back" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#236CDB] py-2 pl-16 pr-4 text-white lg:pl-4">
      <p className="text-sm font-semibold">Welcome back! There is something new on the ice.</p>
      <div className="flex gap-2">
        <Link href="/whats-new" onClick={() => close('opened')} className="inline-flex min-h-11 items-center rounded-md bg-white px-3 text-sm font-bold text-slate-900">
          See what&apos;s new
        </Link>
        <button type="button" onClick={() => close('dismissed')} className="min-h-11 rounded-md px-3 text-sm underline">
          Later
        </button>
      </div>
    </aside>
  )
}
