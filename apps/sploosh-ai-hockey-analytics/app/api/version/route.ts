import { NextResponse } from 'next/server'
import { getVersionInfo } from '@/lib/version'

// Asked by open tabs to learn whether a newer version has been deployed
export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json({ version: getVersionInfo().version }, { headers: { 'Cache-Control': 'no-store' } })
}
