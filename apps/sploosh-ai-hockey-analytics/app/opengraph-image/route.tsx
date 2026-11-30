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
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0b1d33 0%, #123a5c 60%, #1d6f8f 100%)',
          color: 'white',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          <img src={logoSrc} width={140} height={140} alt="" />
          <div style={{ fontSize: 64, fontWeight: 700, whiteSpace: 'nowrap' }}>{SITE.name}</div>
        </div>
        <div style={{ fontSize: 44, marginTop: 44, color: '#99d9d9' }}>See every shot. Replay every goal.</div>
      </div>
    ),
    { ...size }
  )
}
