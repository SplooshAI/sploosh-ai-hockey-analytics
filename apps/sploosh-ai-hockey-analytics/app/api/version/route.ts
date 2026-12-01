import { NextResponse } from 'next/server'
import { getVersionInfo } from '@/lib/version'
import { releases } from '@/lib/releases'

// Asked by open tabs to learn whether a newer version has been deployed
export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json({ version: getVersionInfo().version, releases: releases.slice(0, 20) }, { headers: { 'Cache-Control': 'no-store' } })
}
