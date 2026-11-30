const { defineConfig, devices } = require('@playwright/test')

module.exports = defineConfig({
  testDir: '.',
  // The app reads the live NHL feed, which asks for a slowdown when hit hard. One page at a time,
  // and long enough to sit through the app's own automatic retry
  timeout: 240_000,
  expect: { timeout: 30_000 },
  workers: 1,
  retries: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.SMOKE_BASE_URL || 'http://localhost:3000',
    acceptDownloads: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'] } },
    // WebKit is the engine behind Safari. It is not a real iPhone
    { name: 'iphone-webkit', use: { ...devices['iPhone 14 Pro'] } },
  ],
})
