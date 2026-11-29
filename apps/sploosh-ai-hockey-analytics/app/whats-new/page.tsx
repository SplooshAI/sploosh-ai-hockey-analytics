import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { UpdatesSignup } from '@/components/shared/updates/updates-signup'
import { MarkNewsSeen } from '@/components/shared/welcome-back/welcome-back'
import { SITE } from '@/lib/constants'
import { news, PROMO_VIDEO } from '@/lib/whats-new'

export const metadata: Metadata = {
  title: `What's new | ${SITE.name}`,
  description: 'New features in Sploosh.AI Hockey Analytics.',
}

export default function WhatsNewPage() {
  return (
    <main className="h-[100dvh] overflow-y-auto bg-[#181A20] text-white">
      <MarkNewsSeen />
      <div className="mx-auto flex max-w-2xl flex-col gap-6 p-5 sm:p-8">
        <Link href="/" className="inline-flex min-h-11 items-center self-start underline">
          Back to games
        </Link>
        <header className="flex flex-col items-center gap-3 text-center">
          <Image src="/sploosh.ai/sploosh-ai-character-transparent.png" alt="Sploosh.AI" width={112} height={100} priority />
          <h1 className="text-3xl font-black sm:text-4xl">What&apos;s new</h1>
          <p className="text-slate-300">Sploosh.AI Hockey Analytics</p>
        </header>

        {/* An invitation, never a gate: everything below is there without signing up */}
        <section aria-label="Get updates" className="flex flex-col items-center gap-3 rounded-2xl bg-[#236CDB] p-5 text-center">
          <p className="font-semibold">Want the next batch in your inbox, with a few surprises?</p>
          <UpdatesSignup place="whats_new" />
          <a href="#news" className="inline-flex min-h-11 items-center underline">
            Just show me what&apos;s new
          </a>
        </section>

        {PROMO_VIDEO && (
          <video controls playsInline preload="metadata" src={PROMO_VIDEO} className="w-full rounded-2xl">
            <track kind="captions" />
          </video>
        )}

        <ul id="news" className="flex flex-col gap-3">
          {news.map((item) => (
            <li key={item.title} className="rounded-2xl border border-white/15 bg-white/5 p-4">
              <h2 className="text-lg font-bold text-sky-300">{item.title}</h2>
              <p className="text-slate-200">{item.detail}</p>
            </li>
          ))}
        </ul>
        <p className="pb-4 text-center text-sm text-slate-400">
          <Link href="/privacy" className="underline">
            Privacy
          </Link>
        </p>
      </div>
    </main>
  )
}
