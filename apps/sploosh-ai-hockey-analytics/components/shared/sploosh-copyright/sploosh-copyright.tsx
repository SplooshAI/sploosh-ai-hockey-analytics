'use client'

import { FooterNav } from '@/components/shared/footer-nav/footer-nav'

/**
 * SplooshCopyright - Displays Sploosh.AI copyright and platform information
 * 
 * This component provides copyright notice for the Sploosh.AI Hockey Analytics platform.
 * 
 * @example
 * <SplooshCopyright variant="sidebar" />
 * <SplooshCopyright variant="footer" />
 */

interface SplooshCopyrightProps {
  /** Display variant - sidebar for compact view, footer for full view */
  variant?: 'sidebar' | 'footer'
}

export function SplooshCopyright({ variant = 'footer' }: SplooshCopyrightProps) {
  const currentYear = new Date().getFullYear()
  
  if (variant === 'sidebar') {
    return (
      <div className="text-xs text-muted-foreground">
        <p className="font-medium">
          <a 
            href="https://www.sploosh.ai" 
            target="_blank" 
            rel="noopener noreferrer"
            className="hover:text-primary transition-colors"
          >
            Sploosh.AI
          </a>
          {' '}Hockey Analytics
        </p>
        <p className="mt-1">
          © {currentYear}{' '}
          <a 
            href="https://www.sploosh.ai" 
            target="_blank" 
            rel="noopener noreferrer"
            className="hover:text-primary transition-colors"
          >
            Sploosh.AI
          </a>
          . All rights reserved.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-3 text-center text-sm text-muted-foreground">
      <FooterNav />
      <p className="font-medium">
        <a
          href="https://www.sploosh.ai"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-primary transition-colors"
        >
          Sploosh.AI
        </a>
        {' '}Hockey Analytics
      </p>
      <p className="text-xs">Advanced hockey analytics and visualization platform</p>
      <p className="text-xs">
        © {currentYear}{' '}
        <a
          href="https://www.sploosh.ai"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-primary transition-colors"
        >
          Sploosh.AI
        </a>
        . All rights reserved.
      </p>
    </div>
  )
}
