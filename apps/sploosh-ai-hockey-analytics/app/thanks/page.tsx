import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { SITE } from '@/lib/constants'

export const metadata: Metadata = { title: `Thank you | ${SITE.name}`, robots: { index: false } }

/** Where Flodesk sends a new subscriber */
export default function ThanksPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center gap-4 p-6 text-center leading-relaxed">
      <Image src="/sploosh.ai/sploosh-ai-character-transparent.png" alt="" width={160} height={143} priority />
      <h1 className="text-3xl font-black">Thank you!</h1>
      <p>You are almost on the list for news and new features from Sploosh.AI Hockey Analytics.</p>
      <p className="text-sm text-muted-foreground">Look for an email asking you to confirm, and check the spam folder if it is not there.</p>
      <Link href="/" className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 font-bold text-primary-foreground">
        Back to games
      </Link>
    </main>
  )
}
