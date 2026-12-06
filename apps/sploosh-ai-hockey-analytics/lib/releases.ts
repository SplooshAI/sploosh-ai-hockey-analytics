// What is new, for visitors. releases.json is the only list: add an entry at the top in the same pull request
// as the change it describes. The id never changes and needs no version number, so a tab can tell what it lacks.
import list from './releases.json'

export interface Release {
  id: string
  date: string
  title: string
  detail: string
  /** A small picture of the change, drawn by release-art.tsx */
  art?: string
  /** Where on this site the change can be tried */
  try?: { label: string; href: string }
}

export const releases: Release[] = list

const SEEN_KEY = 'hockey-news-seen'

/** What the server lists that this build has never heard of: the changes a refresh would bring */
export function newReleases(server: unknown, known: Release[] = releases): Release[] {
  if (!Array.isArray(server)) return []
  const ids = new Set(known.map((release) => release.id))
  return (server as Release[]).filter((release) => typeof release?.id === 'string' && typeof release.title === 'string' && !ids.has(release.id))
}

/** What a returning visitor has not been told about. Older browsers remembered only a date */
export function unseenReleases(seen: string | null, all: Release[] = releases): Release[] {
  if (!seen) return all.slice(0, 3)
  const at = all.findIndex((release) => release.id === seen)
  return at >= 0 ? all.slice(0, at) : all.filter((release) => release.date > seen.slice(0, 10))
}

export function readSeenNews(): string | null {
  return window.localStorage.getItem(SEEN_KEY)
}

export function markNewsSeen(id: string | undefined = releases[0]?.id) {
  try {
    if (id) window.localStorage.setItem(SEEN_KEY, id)
  } catch {
    // The greeting may show again
  }
}
