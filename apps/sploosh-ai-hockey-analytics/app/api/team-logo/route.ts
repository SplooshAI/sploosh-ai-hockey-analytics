// The shot chart export needs team logos inside the saved file, and the NHL's logo host
// does not allow this page to read them, so they pass through here
const LOGO_PATH = /^\/logos\/(nhl|ntl)\/svg\/[\w-]+\.svg$/

export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get('path') ?? ''
  if (!LOGO_PATH.test(path)) return new Response('Unknown logo', { status: 400 })

  try {
    const response = await fetch(`https://assets.nhle.com${path}`, { redirect: 'error', signal: AbortSignal.timeout(5000) })
    if (!response.ok) return new Response('Logo not available', { status: 502 })
    return new Response(await response.arrayBuffer(), {
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=86400',
        // An SVG opened on its own must not run anything on this origin
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return new Response('Logo not available', { status: 502 })
  }
}
