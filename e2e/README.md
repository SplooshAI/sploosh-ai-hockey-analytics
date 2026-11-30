# Smoke test

A browser check of the running app: the games in [games.js](games.js), shot chart and timeline filters,
export, sharing, and the main pages.

```bash
npm run test:smoke        # the local app, which must already be running (npm run docker:up:detach)
npm run test:smoke:live   # https://hockey-preview.sploosh.ai
```

- Runs in Playwright's own container, from the development Docker Compose file
- Desktop Chrome runs everything. An iPhone-sized WebKit pass runs the first game, the interactions, and the
  pages. WebKit is Safari's engine, not a real iPhone
- Analytics requests are blocked, so a run is never counted
- One page at a time with a 10 second pause (`SMOKE_PAUSE_MS`). The NHL limits requests, and the live site's
  visitors share that limit, so do not run it back to back or during busy games
- Failures leave a screenshot and trace in `e2e/test-results/`
- Not part of CI

## Adding a game

Add a line to `games.js`. Finished games keep the same data. An upcoming game only has its teams checked;
once it has been played, give it a `score` and its `ending`.
