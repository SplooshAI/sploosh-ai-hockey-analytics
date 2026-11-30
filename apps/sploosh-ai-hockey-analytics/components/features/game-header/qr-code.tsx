'use client'
import { SITE } from '@/lib/constants'
import Image from 'next/image'
import { QRCodeSVG } from 'qrcode.react'

type QrVariant = 'sploosh' | 'nhl'

interface QrCardProps {
  url: string
  variant: QrVariant
  /** Accessible name for the QR code itself */
  label: string
  testId: string
  /** Overrides the variant's default hint and link label (e.g. for the app itself rather than a game) */
  hint?: string
  linkLabel?: string
}

const VARIANTS: Record<QrVariant, { title: string; tag?: string; hint: string; linkLabel: string }> = {
  sploosh: {
    title: SITE.title,
    tag: SITE.tag,
    hint: 'Scan or tap to open this game',
    linkLabel: 'Open this game on Sploosh.AI Hockey Analytics',
  },
  nhl: {
    title: 'NHL® Game Center',
    hint: 'Scan or tap to open on NHL.com',
    linkLabel: 'Open NHL® Game Center on NHL.com',
  },
}

/**
 * QrCard - one QR code in its own labelled card.
 * The label sits directly above the code and each variant has its own colors,
 * so the Sploosh.AI code and the NHL code are not mistaken for each other.
 * The code is also a link, so tapping or clicking it opens the same URL in a new tab.
 * Both variants share one plain style: black modules on white with a quiet zone, so they scan
 * the same in light and dark themes. Only the label tells them apart.
 */
export const QrCard: React.FC<QrCardProps> = ({ url, variant, label, testId, hint: hintOverride, linkLabel: linkLabelOverride }) => {
  const { title, tag, hint: defaultHint, linkLabel: defaultLinkLabel } = VARIANTS[variant]
  const hint = hintOverride ?? defaultHint
  const linkLabel = linkLabelOverride ?? defaultLinkLabel
  return (
    <figure data-variant={variant} className="flex w-56 max-w-full flex-col items-center gap-2 rounded-xl border border-border bg-card p-3">
      <figcaption className="flex flex-col items-center gap-0.5 text-center">
        {variant === 'sploosh' && (
          <Image src="/sploosh.ai/sploosh-ai-character-transparent.png" alt="" width={32} height={29} />
        )}
        <span className="text-xs font-semibold leading-tight text-foreground">
          <span className="block">{title}</span>
          {tag && <span className="block">{tag}</span>}
        </span>
        <span className="text-[11px] text-muted-foreground">{hint}</span>
      </figcaption>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={linkLabel}
        title={linkLabel}
        className="rounded-md ring-offset-2 transition-shadow hover:ring-2 hover:ring-blue-600 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <div role="img" aria-label={label} data-testid={testId} data-url={url} className="rounded-md bg-white">
          <QRCodeSVG value={url} size={136} level="M" marginSize={4} bgColor="#ffffff" fgColor="#000000" aria-hidden="true" />
        </div>
      </a>
    </figure>
  )
}

/** Divider between the two codes: horizontal when stacked, vertical when side by side. */
export const QrDivider: React.FC = () => (
  <hr className="h-0 w-32 border-t-2 border-dashed border-border sm:h-24 sm:w-0 sm:border-l-2 sm:border-t-0" />
)
