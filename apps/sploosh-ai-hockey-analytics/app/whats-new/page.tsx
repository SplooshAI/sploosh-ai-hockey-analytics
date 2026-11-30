import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { UpdatesSignup } from '@/components/shared/updates/updates-signup'
import { MarkNewsSeen } from '@/components/shared/welcome-back/welcome-back'
import { SITE } from '@/lib/constants'
import { news } from '@/lib/whats-new'
import { PromoVideo } from '@/components/shared/promo/promo-video'
import { PageLayout } from '@/components/layouts/page-layout'

export const metadata: Metadata = {
  title: `What's new | ${SITE.name}`,
  description: 'New features in Sploosh.AI Hockey Analytics.',
}

export default function WhatsNewPage() {
  return (
    <PageLayout>
      <MarkNewsSeen />
      <div className="mx-auto flex max-w-4xl flex-col gap-4 lg:gap-6">
        {/* The left padding on small screens clears the fixed menu button */}
        <div className="flex min-h-11 items-center pl-14 lg:pl-0">
          <Link href="/" className="inline-flex min-h-11 items-center text-sm underline">
            Back to games
          </Link>
        </div>

        <header className="flex items-center gap-4 rounded-lg bg-card p-4 shadow-xs sm:p-6">
          <Image src="/sploosh.ai/sploosh-ai-character-transparent.png" alt="Sploosh.AI" width={72} height={64} priority />
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">What&apos;s new</h1>
            <p className="text-sm text-muted-foreground">{SITE.name}</p>
          </div>
        </header>

        <ul id="news" className="grid gap-3 sm:grid-cols-2">
          {news.map((item) => (
            <li key={item.title} className="rounded-lg border border-border/50 bg-card p-4 shadow-xs">
              <h2 className="font-semibold">{item.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{item.detail}</p>
            </li>
          ))}
        </ul>

        <PromoVideo place="whats_new" />

        {/* An invitation, never a gate: everything above is there without signing up */}
        <section aria-label="Get updates" className="flex flex-col items-center gap-3 rounded-lg border border-border/50 bg-secondary/30 p-5 text-center">
          <p className="font-semibold">Want the next batch in your inbox, with a few surprises?</p>
          <UpdatesSignup place="whats_new" />
        </section>
        <p className="text-center text-sm text-muted-foreground">
          <Link href="/privacy" className="underline">
            Privacy
          </Link>
        </p>
      </div>
    </PageLayout>
  )
}
