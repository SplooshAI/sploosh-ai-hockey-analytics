// The Flodesk signup for news about the app. Nothing loads from Flodesk until a visitor asks to sign up,
// and email addresses go to Flodesk only, never to this app or its analytics.

/** Public by design, from the form's embed code */
export const FLODESK_FORM_ID = '6b0b63c50d596143bd0f6860'
export const FLODESK_ASSETS = 'https://assets.flodesk.com'

type FlodeskWindow = Window & { FlodeskObject?: string; fd?: ((...args: unknown[]) => void) & { q?: unknown[][] } }

/** Flodesk's own loader: calls queue on `fd` until its script arrives */
function loadFlodesk(win: FlodeskWindow) {
  if (win.fd) return
  win.FlodeskObject = 'fd'
  const queue = (...args: unknown[]) => {
    ;(queue.q = queue.q || []).push(args)
  }
  queue.q = [] as unknown[][]
  win.fd = queue
  const version = `?v=${Math.floor(Date.now() / (120 * 1000)) * 60}`
  for (const type of ['mjs', 'js'] as const) {
    const script = win.document.createElement('script')
    script.async = true
    if (type === 'mjs') script.type = 'module'
    else script.noModule = true
    script.src = `${FLODESK_ASSETS}/universal.${type}${version}`
    win.document.head.appendChild(script)
  }
}

export function showSignupForm(containerId: string, win: FlodeskWindow = window as FlodeskWindow) {
  loadFlodesk(win)
  win.fd?.('form', { formId: FLODESK_FORM_ID, containerEl: `#${containerId}` })
}
