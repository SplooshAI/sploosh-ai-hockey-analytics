'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { captureUpdateNotice } from '@/lib/analytics'
import { getVersionInfo } from '@/lib/version'
import { markNewsSeen, newReleases, type Release } from '@/lib/releases'
import { ChangeList } from './change-list'

const CHECK_EVERY_MS = 10 * 60 * 1000

/**
 * Tells an open tab that a newer version has been deployed. It asks when the tab comes back into
 * view, when its window regains focus (switching apps can leave a window visible), and every ten
 * minutes while it is visible. It never reloads on its own. It sits under the replay window, so it
 * waits while a replay is open.
 */
export function UpdateNotice({ reload = () => window.location.reload() }: { reload?: () => void }) {
  const current = getVersionInfo().version
  const [latest, setLatest] = useState<string | null>(null)
  const [changes, setChanges] = useState<Release[]>([])
  const [dismissed, setDismissed] = useState<string | null>(null)
  const reported = useRef<string | null>(null)

  const check = useCallback(async () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine) return
    try {
      const response = await fetch('/api/version', { cache: 'no-store' })
      if (!response.ok) return
      const { version, releases } = await response.json()
      if (typeof version === 'string') {
        setLatest(version)
        setChanges(newReleases(releases))
      }
    } catch {
      // Offline or mid-deploy: ask again later
    }
  }, [])

  useEffect(() => {
    const timer = setInterval(check, CHECK_EVERY_MS)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [check])

  const show = latest !== null && latest !== current && latest !== dismissed

  useEffect(() => {
    if (!show || reported.current === latest) return
    reported.current = latest
    captureUpdateNotice('update_notice_shown', current, latest, changes.length)
  }, [show, latest, current, changes.length])

  if (!show) return null

  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-24 z-40 mx-auto flex max-w-md flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-xl border border-white/20 bg-slate-900 p-3 text-white shadow-2xl sm:bottom-8"
    >
      <div className="w-full text-center">
        <p className="text-sm font-semibold">A new version is available</p>
        <p className="text-xs text-slate-300 tabular-nums">
          You have <span className="whitespace-nowrap">v{current}</span>, the latest is{' '}
          <span className="whitespace-nowrap font-semibold text-white">v{latest}</span>
        </p>
      </div>
      <ChangeList changes={changes} className="text-slate-200" />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            captureUpdateNotice('update_notice_refreshed', current, latest, changes.length)
            // Told here, so the welcome back greeting does not repeat it
            if (changes.length) markNewsSeen(changes[0].id)
            reload()
          }}
          className="min-h-11 rounded-md bg-white px-4 text-sm font-bold text-slate-900 hover:bg-sky-100"
        >
          Refresh
        </button>
        <button
          type="button"
          onClick={() => {
            captureUpdateNotice('update_notice_dismissed', current, latest, changes.length)
            setDismissed(latest)
          }}
          className="min-h-11 rounded-md border border-white/30 px-4 text-sm font-medium hover:bg-white/10"
        >
          Later
        </button>
        {changes.length > 0 && (
          // A full page load on purpose: it brings the new version along with the news
          <a
            href="/whats-new"
            onClick={() => captureUpdateNotice('update_notice_opened', current, latest, changes.length)}
            className="inline-flex min-h-11 items-center whitespace-nowrap px-2 text-sm underline"
          >
            What&apos;s new
          </a>
        )}
      </div>
    </div>
  )
}
