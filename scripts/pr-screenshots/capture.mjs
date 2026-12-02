// Captures the pages listed in shots.json from a running copy of the app.
//
// Usage: node capture.mjs <baseUrl> <outDir> <prefix>
//   e.g. node capture.mjs http://localhost:3100 out before
// writes out/before-game-desktop.png, out/before-game-mobile.png, ...
//
// Exits non-zero if any page fails to render its expected content, so a
// broken or unreachable app fails the PR check instead of producing a blank
// screenshot that looks like a pass.
import { chromium } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const [baseUrl, outDir, prefix] = process.argv.slice(2)
if (!baseUrl || !outDir || !prefix) {
  console.error('Usage: node capture.mjs <baseUrl> <outDir> <prefix>')
  process.exit(2)
}

const here = path.dirname(fileURLToPath(import.meta.url))
const { shots: allShots } = JSON.parse(await readFile(path.join(here, 'shots.json'), 'utf8'))
const selected = process.env.SHOT_NAMES?.split(',').filter(Boolean)
const shots = selected ? allShots.filter((shot) => selected.includes(shot.name)) : allShots
if (!shots.length) throw new Error('No screenshot targets selected')
await mkdir(outDir, { recursive: true })

const browser = await chromium.launch()
let failed = 0
try {
  for (const shot of shots) {
    const context = await browser.newContext({ viewport: shot.viewport, deviceScaleFactor: 1 })
    const page = await context.newPage()
    const file = path.join(outDir, `${prefix}-${shot.name}.png`)
    let ok = false
    for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
      try {
        const route = prefix === 'before' ? shot.beforePath ?? shot.path : shot.path
        if (shot.localStorage) {
          await page.addInitScript((values) => {
            for (const [key, value] of Object.entries(values)) {
              const prepared = value === '__RETURNING_VISIT__'
                ? JSON.stringify({ first: Date.now() - 4 * 86400000, last: Date.now() - 3 * 86400000, count: 1, sinceLast: '1-6 days' })
                : value
              localStorage.setItem(key, prepared)
            }
          }, shot.localStorage)
        }
        await page.goto(new URL(route, baseUrl).toString(), { waitUntil: 'domcontentloaded', timeout: 30000 })
        const expected = prefix === 'before' ? shot.beforeWaitFor ?? shot.waitFor : shot.waitFor
        await page.waitForSelector(expected, { timeout: 20000 })
        if (shot.readyFor) await page.waitForSelector(shot.readyFor, { timeout: 20000 })
        if (shot.click) {
          const target = page.locator(shot.click).first()
          if (await target.isVisible()) await target.click()
        }
        if (shot.hide?.length) {
          await page.addStyleTag({ content: shot.hide.map((selector) => `${selector} { display: none !important; }`).join('\n') })
        }
        if (shot.settleMs) await page.waitForTimeout(shot.settleMs)
        ok = true
      } catch (err) {
        console.error(`  ${shot.name}: attempt ${attempt} failed: ${err.message.split('\n')[0]}`)
      }
    }
    await page.screenshot({ path: file })
    console.log(`${ok ? 'captured' : 'FAILED  '} ${file}`)
    if (!ok) failed++
    await context.close()
  }
} finally {
  await browser.close()
}
process.exit(failed ? 1 : 0)
