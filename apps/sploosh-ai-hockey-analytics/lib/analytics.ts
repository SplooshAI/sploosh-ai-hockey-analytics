// All PostHog events go through this file. Send allowlisted values only, never the raw
// address bar, free text, or personal data. Events: docs/deployment/analytics.md
const productionHost = 'hockey-preview.sploosh.ai'
const endpoint = 'https://us.i.posthog.com/i/v0/e/'
const preferenceKey = 'hockey-analytics-off'
const preferenceEvent = 'hockey-analytics-preference'
const routes = new Set(['/', '/privacy'])

let optedOutInMemory: boolean | undefined
let visitId: string | undefined

export function optedOut(): boolean {
  try {
    return optedOutInMemory ?? window.localStorage.getItem(preferenceKey) === '1'
  } catch {
    return optedOutInMemory ?? false
  }
}

export function setAnalyticsEnabled(enabled: boolean) {
  optedOutInMemory = !enabled
  try {
    if (enabled) window.localStorage.removeItem(preferenceKey)
    else window.localStorage.setItem(preferenceKey, '1')
    optedOutInMemory = undefined
  } catch {
    // The in-memory preference still applies if the browser blocks storage.
  }
  if (!enabled) visitId = undefined
  window.dispatchEvent(new Event(preferenceEvent))
}

export function subscribeToAnalyticsPreference(listener: () => void) {
  window.addEventListener(preferenceEvent, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(preferenceEvent, listener)
    window.removeEventListener('storage', listener)
  }
}

export type Entry = 'default' | 'game' | 'date'

export function entryKind(params: { has: (name: string) => boolean }): Entry {
  if (params.has('gameId')) return 'game'
  return params.has('date') ? 'date' : 'default'
}

export function capturePageview(pathname: string, entry: Entry, hasTz: boolean) {
  if (routes.has(pathname)) capture('$pageview', pathname, { entry, has_tz: hasTz })
}

function capture(event: '$pageview', pathname: string, properties: Record<string, string | number | boolean>) {
  const token = process.env.NEXT_PUBLIC_HOCKEY_POSTHOG_TOKEN
  if (!token || window.location.hostname !== productionHost || optedOut() || navigator.doNotTrack === '1') return

  visitId ??= crypto.randomUUID()
  void fetch(endpoint, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: token,
      event,
      distinct_id: visitId,
      properties: {
        ...properties,
        $pathname: pathname,
        // Fills PostHog's URL / Screen column, built from the allowlisted path
        $current_url: `https://${productionHost}${pathname}`,
        $host: productionHost,
        $process_person_profile: false,
      },
    }),
  }).catch(() => {
    // The app works independently of analytics delivery.
  })
}
