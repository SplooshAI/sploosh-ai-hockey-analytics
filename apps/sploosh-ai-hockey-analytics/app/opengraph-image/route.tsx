import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { SITE } from '@/lib/constants'

const size = { width: 1200, height: 630 }

export async function GET() {
  const logo = await readFile(
    path.join(process.cwd(), 'public/sploosh.ai/sploosh-ai-character-transparent.png')
  )
  const logoSrc = `data:image/png;base64,${logo.toString('base64')}`

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 40,
          background: 'linear-gradient(135deg, #0b1d33 0%, #123a5c 60%, #1d6f8f 100%)',
          color: 'white',
        }}
      >
        <img src={logoSrc} width={220} height={220} alt="" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, whiteSpace: 'nowrap' }}>
          <div style={{ fontSize: 58, fontWeight: 700, lineHeight: 1.1 }}>{SITE.name}</div>
          <div style={{ fontSize: 38, lineHeight: 1.2, color: '#99d9d9' }}>See every shot. Replay every goal.</div>
        </div>
      </div>
    ),
    { ...size }
  )
}
