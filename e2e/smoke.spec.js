const { test, expect } = require('@playwright/test')
const fs = require('node:fs/promises')
const games = require('./games')

const [main] = games
// A breather between page loads, so a run does not use up the NHL's patience for real visitors
const PAUSE_MS = Number(process.env.SMOKE_PAUSE_MS ?? 10_000)
const endings = { REG: /Final(?! \()/i, OT: /Final \(OT\)/i, SO: /Final \(SO\)/i }
let pageErrors

test.beforeEach(async ({ page }) => {
  pageErrors = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  // A test visit must never be counted
  await page.route(/posthog\.com/, (route) => route.abort())
  // No share sheet, so sharing copies and export downloads. The copied text is kept for the test to read
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text) => { window.__copied = text } },
    })
  })
})

test.afterEach(() => {
  expect(pageErrors, 'uncaught errors on the page').toEqual([])
})

const copied = (page) => page.evaluate(() => window.__copied)
const markers = (page) => page.locator('#shot-chart svg circle, #shot-chart svg polygon, #shot-chart svg line').count()
const eventCount = async (page) => Number((await page.getByText(/^\d+ events$/).textContent()).split(' ')[0])

// The game's own scorebug, not the ones in the sidebar's list
const scorebug = (page) => page.locator('[data-testid="scorebug"][data-variant="split"]').first()

async function openGame(page, game) {
  await page.waitForTimeout(PAUSE_MS)
  await page.goto(`/?gameId=${game.id}`)
  // Longer than usual: after "The NHL is temporarily limiting requests" the page retries by itself
  await expect(scorebug(page), 'scorebug, perhaps held back by the NHL limiting requests').toContainText(game.away, { timeout: 150_000 })
  await expect(scorebug(page)).toContainText(game.home)
  if (game.ending !== 'upcoming' && !game.noChart) {
    await expect(page.locator('#play-by-play')).toBeVisible()
    await expect(page.locator('#shot-chart')).toBeVisible()
  }
}

for (const game of games) {
  test(`${game.away} at ${game.home}, ${game.why} (${game.id})`, async ({ page, request }, testInfo) => {
    // The whole list runs once, on desktop. The phone checks the first game's layout
    test.skip(testInfo.project.name !== 'desktop-chrome' && game !== main, 'listed games run on desktop')
    await openGame(page, game)
    if (game.ending !== 'upcoming') await expect(scorebug(page)).toContainText(endings[game.ending] ?? new RegExp(`Final \\(${game.ending}\\)`, 'i'))
    if (game.score) {
      const [away, home] = game.score
      await expect(scorebug(page).locator('span.tabular-nums')).toHaveText([String(away), String(home)])
    }
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', new RegExp(`gameId=${game.id}`))
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', new RegExp(`share-image\\?gameId=${game.id}`))
    if (game.ending !== 'upcoming' && !game.noChart) {
      await expect(page.getByTestId('qr-share').first()).toHaveAttribute('data-url', new RegExp(`gameId=${game.id}`))
    }

    const card = await request.get(`/api/share-image?gameId=${game.id}`, { maxRedirects: 0 })
    expect(card.status()).toBe(200)
    expect(card.headers()['content-type']).toContain('image/png')

    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(sideways, 'sideways scroll in pixels').toBeLessThanOrEqual(0)
  })
}

for (const game of games.filter((g) => g.plays)) {
  for (const event of game.plays) {
    test(`shared play ${event} from ${game.away} at ${game.home}, ${game.why}`, async ({ page, request }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop-chrome', 'listed plays run on desktop')
      await page.waitForTimeout(PAUSE_MS)
      await page.goto(`/?gameId=${game.id}&event=${event}`)
      await expect(page.locator(`#play-${event}`)).toHaveAttribute('data-linked', 'true', { timeout: 150_000 })
      await expect(page.locator(`#play-${event}`)).toContainText('Shared with you')
      const card = await request.get(`/api/share-image?gameId=${game.id}&event=${event}`, { maxRedirects: 0 })
      expect(card.status()).toBe(200)
    })
  }
}

test('shot chart filters change the markers and clear again', async ({ page }) => {
  await openGame(page, main)
  const chart = page.locator('#shot-chart')
  await expect.poll(() => markers(page)).toBeGreaterThan(0)
  const everything = await markers(page)

  await chart.locator('select').nth(0).selectOption({ index: 1 })
  await expect.poll(() => markers(page)).toBeLessThan(everything)
  await chart.locator('select').nth(1).selectOption({ index: 1 })
  await chart.getByRole('checkbox', { name: 'Goals' }).uncheck()

  await chart.getByRole('button', { name: 'Clear Filters' }).click()
  await expect(chart.locator('select').nth(0)).toHaveValue('')
  await expect(chart.locator('select').nth(1)).toHaveValue('')
  for (const name of ['Goals', 'Shots', 'Miss/Block']) await expect(chart.getByRole('checkbox', { name })).toBeChecked()
  await expect.poll(() => markers(page)).toBe(everything)
})

test('timeline filters by period and kind of play', async ({ page }) => {
  await openGame(page, main)
  const timeline = page.locator('#play-by-play')
  await timeline.getByRole('button', { name: 'Select All' }).click()
  const everything = await eventCount(page)

  await timeline.getByRole('button', { name: '1st', exact: true }).click()
  await expect.poll(() => eventCount(page)).toBeLessThan(everything)

  await timeline.getByRole('button', { name: 'All Periods' }).click()
  await timeline.getByRole('button', { name: 'Clear All' }).click()
  await timeline.getByRole('button', { name: /^Penalties \(\d+\)/ }).click()
  await expect(timeline.locator('article[data-event-type="penalty"]').first()).toBeVisible()
  await expect(timeline.locator('article:not([data-event-type="penalty"])')).toHaveCount(0)
})

test('exports the shot chart as SVG, PNG, and JPG', async ({ page }, testInfo) => {
  await openGame(page, main)
  await page.locator('#shot-chart').getByRole('button', { name: 'Export', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Export shot chart' })
  await dialog.getByRole('button', { name: 'Large scorebug' }).click()
  await dialog.getByRole('checkbox', { name: 'Legend' }).check()
  await dialog.getByRole('checkbox', { name: 'Team stats' }).check()
  await expect(dialog.getByRole('img', { name: 'Preview of the exported shot chart' })).toBeVisible()

  for (const format of ['svg', 'png', 'jpg']) {
    const button = dialog.getByRole('button', { name: format.toUpperCase(), exact: true })
    await expect(button).toBeEnabled()
    const [download] = await Promise.all([page.waitForEvent('download'), button.click()])
    expect(download.suggestedFilename()).toMatch(new RegExp(`\\.${format}$`))
    const file = testInfo.outputPath(download.suggestedFilename())
    await download.saveAs(file)
    expect((await fs.stat(file)).size, `${format} bytes`).toBeGreaterThan(5_000)
  }

  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toHaveCount(0)
})

test('shares a view and a play, and the shared play opens highlighted', async ({ page }) => {
  await openGame(page, main)
  const timeline = page.locator('#play-by-play')
  await timeline.getByRole('button', { name: 'Share view' }).click()
  await expect.poll(() => copied(page)).toContain(`gameId=${main.id}`)

  await timeline.getByRole('button', { name: 'Clear All' }).click()
  await timeline.getByRole('button', { name: /^Goals \(\d+\)/ }).click()
  await timeline.locator('article[data-event-type="goal"]').first().getByRole('button', { name: /^Share / }).click()
  await expect.poll(() => copied(page)).toContain('event=')

  const link = new URL(await copied(page))
  const event = link.searchParams.get('event')
  await page.goto(`/?gameId=${main.id}&event=${event}`)
  await expect(page.locator(`#play-${event}`)).toHaveAttribute('data-linked', 'true')
  await expect(page.locator(`#play-${event}`)).toContainText('Shared with you')

  const card = await page.request.get(`/api/share-image?gameId=${main.id}&event=${event}`, { maxRedirects: 0 })
  expect(card.status()).toBe(200)
})

test('the shot popup waits for the pointer to rest, and Escape closes it', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chrome', 'hover is a desktop pointer')
  await openGame(page, main)
  const popup = page.locator('div.fixed.z-60')
  await page.locator('#shot-chart').scrollIntoViewIfNeeded()
  const marker = page.locator('#shot-chart svg circle.cursor-pointer').first()
  await marker.hover({ force: true })
  // Not at once, so a pointer on its way elsewhere is not met by a popup
  await expect(popup).toHaveCount(0)
  await expect(popup).toBeVisible({ timeout: 5_000 })
  await page.keyboard.press('Escape')
  await expect(popup).toHaveCount(0)
})

// The goalie cards name the record by what the season had: ties ended after 2003-04, overtime losses began in 1999-2000
const recordEras = [
  { id: 2026020528, season: '2026-27 season', record: 'W-L-OTL', not: ['W-L-T'], why: 'this season' },
  { id: 2005020500, season: '2005-06 season', record: 'W-L-OTL', not: ['W-L-T'], why: 'the first season without ties' },
  { id: 2003020500, season: '2003-04 season', record: 'W-L-T-OTL', not: ['W-L-OTL'], why: 'ties and overtime losses' },
  { id: 1998020500, season: '1998-99 season', record: 'W-L-T', not: ['W-L-OTL', 'W-L-T-OTL'], why: 'ties, before overtime losses' },
]

for (const era of recordEras) {
  test(`goalie cards label the record ${era.record}, ${era.why} (${era.id})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chrome', 'the cards are checked once, on desktop')
    await page.waitForTimeout(PAUSE_MS)
    await page.goto(`/?gameId=${era.id}`)
    const goalies = page.getByRole('region', { name: /Goalies/ })
    await expect(goalies, 'goalie cards, once the shots are in').toBeVisible({ timeout: 150_000 })
    // Both the game and the season show, under their headings
    await expect(goalies.getByRole('heading', { name: 'This game' }).first()).toBeVisible()
    await expect(goalies.getByRole('heading', { name: era.season }).first()).toBeVisible()
    await expect(goalies.getByText(era.record, { exact: true }).first()).toBeVisible()
    for (const other of era.not) await expect(goalies.getByText(other, { exact: true })).toHaveCount(0)
  })
}

test('the Contact page sends a message, and nothing is emailed', async ({ page }) => {
  // The server is never asked to send mail: the answer is made up here
  let sent
  await page.route('**/api/feedback', async (route) => {
    sent = route.request().postDataJSON()
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"message":"Sent"}' })
  })
  await page.goto('/contact')
  await expect(page.getByRole('heading', { name: 'Contact' })).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(4)
  await page.getByRole('radio', { name: 'Feature request' }).check()
  await page.getByLabel('Message').fill('A smoke test, not a person')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByRole('status')).toContainText('your message is on its way')
  expect(sent).toMatchObject({ kind: 'feature', message: 'A smoke test, not a person', website: '' })
})

for (const [path, text] of [['/', 'Watch the 1-minute tour'], ['/whats-new', "What's new"], ['/privacy', 'Privacy'], ['/contact', 'What is this about?']]) {
  test(`page ${path} loads`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByText(text).first()).toBeVisible()
  })
}
