import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { PageLayout } from '@/components/layouts/page-layout'
import { ContactForm } from '@/components/shared/feedback/contact-form'
import { SITE } from '@/lib/constants'

export const metadata: Metadata = {
  title: `Contact | ${SITE.name}`,
  description: 'Request a feature, report a bug, or share feedback about Sploosh.AI Hockey Analytics.',
}

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams
  return (
    <PageLayout>
      <div className="mx-auto max-w-2xl space-y-4 leading-relaxed">
        {/* The left margin on small screens clears the fixed menu button */}
        <header className="ml-14 flex min-h-11 items-center gap-3 lg:ml-0">
          <Image src="/sploosh.ai/sploosh-ai-character-transparent.png" alt="Sploosh.AI" width={72} height={64} priority className="h-auto w-12" />
          <h1 className="text-2xl font-bold">Contact</h1>
        </header>
        <Link href="/" className="inline-flex min-h-11 items-center underline">
          Back to games
        </Link>
        <p>Ask for a feature, report a bug, share what you think, or write about anything else.</p>
        <ContactForm key={kind} initialKind={kind} />
        <p className="text-sm text-muted-foreground">
          What you write is emailed to us and used only to answer you and improve the app. <Link href="/privacy" className="underline">What we collect</Link>
        </p>
      </div>
    </PageLayout>
  )
}
