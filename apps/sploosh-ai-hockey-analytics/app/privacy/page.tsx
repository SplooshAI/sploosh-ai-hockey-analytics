import { SIGNUP_LABEL } from '@/components/shared/updates/signup-label'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { PageLayout } from '@/components/layouts/page-layout'
import { AnalyticsPreference } from '@/components/shared/analytics'
import { AnalyticsCategories } from '@/components/shared/analytics/analytics-categories'
import { SITE } from '@/lib/constants'

export const metadata: Metadata = { title: `Privacy | ${SITE.name}` }

export default function PrivacyPage() {
  return (
    <PageLayout>
      <div className="mx-auto max-w-2xl space-y-4 leading-relaxed [&_h2]:pt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5">
        {/* The left margin on small screens clears the fixed menu button */}
        <header className="ml-14 flex min-h-11 items-center gap-3 lg:ml-0">
          <Image src="/sploosh.ai/sploosh-ai-character-transparent.png" alt="Sploosh.AI" width={72} height={64} priority className="h-auto w-12" />
          <h1 className="text-2xl font-bold">Privacy</h1>
        </header>
        <Link href="/" className="inline-flex min-h-11 items-center underline">
          Back to games
        </Link>
        <p className="text-sm text-muted-foreground">Last updated 2026-12-17</p>

        <h2>What we do not collect</h2>
        <ul>
          <li>There are no accounts, so no names or passwords. An email address reaches us only if you give one with feedback or sign up for updates.</li>
          <li>We do not sell or share information about you with advertisers.</li>
        </ul>

        <h2>What stays on your device</h2>
        <p>Your shot chart and timeline preferences, cached game data and images, your analytics choice, and the dates and number of your visits (so we can welcome you back) are saved in this browser.</p>

        <h2>Analytics</h2>
        <p>
          On the live site, anonymous page views and browsing events are on by default when analytics is configured.
          PostHog receives the page path, whether you arrived at the plain address or a link to a game or date, whether
          the link set a time zone, which games you open (teams, date, score and clock at that moment), which dates you
          browse to, which sections of a game you view (and whether it had started or finished) and which filters you change, whether you share a game, whether you play the tour video and watch it to the end, which changes on What&apos;s new you go to try, whether you preview or export its shot chart (with the format, scorebug size, extras, filters, and whether it was shared or downloaded), which share codes and outside links (NHL, Sploosh.AI, GitHub) you open, which shot details and replays you open (with the team, player, time and score of that play) and whether a replay fails, which plays and filtered views you share and whether you arrived on one, which version of the app you are running, the kind of device you use (phone, tablet or computer), its operating system and browser with their versions, its screen size and, where the browser offers it, its model, whether you are told about a newer one and what you choose,
          whether the NHL rate-limits a game data request, which feed was affected, whether it was an automatic retry,
          whether this browser is new or returning and roughly how long since its last visit, and a random ID kept in browser memory until you reload or close the page. We respect Do Not Track
          and use no analytics cookies or session recordings. Your choice here is saved in this browser.
        </p>
        <p>Turn analytics off altogether, or turn off one kind. The same choices are under the gear at the top of the sidebar.</p>
        <AnalyticsPreference />
        <AnalyticsCategories />

        <h2>Feedback you send</h2>
        <p>
          The Contact page and the feedback form under the gear email us what you write, and your name, subject, and email
          address if you give them. Name and email are only needed if you would like a reply, and are used only to reply to you.
          If you leave the box ticked, we also get the page you were on, the app version, and your device type. It is sent
          through Postmark and used only to answer you and improve the app. It is not part of analytics,
          which records just that a message was sent, its kind (feature request, bug, feedback, or other), and whether it
          came from the Contact page or the gear.
        </p>

        <h2>Email updates</h2>
        <p>
          If you choose <strong>{SIGNUP_LABEL}</strong>, your name and email address go to Flodesk, the email service we
          use, and are used only to send you news about this app. This app never sees or stores them. Flodesk&apos;s script and
          form load only when you press that button. Unsubscribe from any email, any time.
        </p>

        <h2>Game data</h2>
        <p>Scores, play by play, images, and replays come from the NHL, and loading them contacts NHL servers.</p>
      </div>
    </PageLayout>
  )
}
