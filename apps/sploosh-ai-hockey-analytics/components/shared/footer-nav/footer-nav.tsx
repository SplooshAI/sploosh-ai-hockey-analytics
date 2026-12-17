'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Mail, ShieldCheck, Sparkles } from 'lucide-react'

const PAGES = [
  { href: '/whats-new', label: "What's new", Icon: Sparkles },
  { href: '/contact', label: 'Contact', Icon: Mail },
  { href: '/privacy', label: 'Privacy', Icon: ShieldCheck },
]

/** The pages about the app itself, together in one row at the foot of every page */
export function FooterNav() {
  const here = usePathname()
  return (
    <nav aria-label="About this app" className="flex flex-wrap justify-center gap-2">
      {PAGES.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={here === href ? 'page' : undefined}
          className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-md border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted aria-[current=page]:border-[#236CDB] aria-[current=page]:text-[#236CDB]"
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  )
}
