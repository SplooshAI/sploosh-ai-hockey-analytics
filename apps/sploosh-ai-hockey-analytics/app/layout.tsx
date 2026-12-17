import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { SITE } from "@/lib/constants"
import { ErrorBoundary } from "@/components/shared/error"
import { AnalyticsLinks, AnalyticsPageview } from "@/components/shared/analytics"
import { Suspense } from "react"
import { UpdateNotice } from "@/components/shared/update-notice/update-notice"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: SITE.name,
  description: SITE.description,
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    title: SITE.name,
    description: SITE.description,
    url: SITE.url,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE.name,
    description: SITE.description,
  },
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // Browser extensions add attributes to <html> before React loads, which would warn in development
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Suspense fallback={null}>
          <AnalyticsPageview />
        </Suspense>
        <AnalyticsLinks />
        <UpdateNotice />
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </body>
    </html>
  )
} 