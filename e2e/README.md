# Smoke test

A browser check of the running app: the games in [games.js](games.js), the goalie cards' record label in four eras
(`recordEras` in `smoke.spec.js`: W-L-OTL, W-L-T-OTL, W-L-T), shot chart and timeline filters,
export, sharing, and the main pages.

```bash
npm run test:smoke        # the local app, which must already be running (npm run docker:up:detach)
npm run test:smoke:live   # https://hockey-preview.sploosh.ai
```

Any other address: set `SMOKE_BASE_URL`, which also works with `test:smoke:watch`.

```bash
SMOKE_BASE_URL=https://some-preview.sploosh.ai npm run test:smoke
```

For an app running on this computer outside the Compose app, use `http://host.docker.internal:<port>`.

To watch it, run one of these, then open <http://localhost:9323>:

```bash
npm run test:smoke:watch        # the local app
npm run test:smoke:watch:live   # the live site
```

That is Playwright's UI mode: pick tests, press play, and follow each step with the page beside it. Choose
the project (desktop or iPhone) in its filter. Stop it with Ctrl+C. After pulling the change that added the
port, run `npm run docker:up:detach` once.

- Runs in Playwright's own container, from the development Docker Compose file
- Desktop Chrome runs everything. An iPhone-sized WebKit pass runs the first game, the interactions, and the
  pages. WebKit is Safari's engine, not a real iPhone
- Analytics requests are blocked, so a run is never counted
- One page at a time with a 10 second pause (`SMOKE_PAUSE_MS`). The NHL limits requests, and the live site's
  visitors share that limit, so do not run it back to back or during busy games
- Failures leave a screenshot and trace in `e2e/test-results/`
- Not part of the PR checks. It runs against the live site every night, see below

## Nightly run

[nightly-smoke.yml](../.github/workflows/nightly-smoke.yml) runs the whole suite against
<https://hockey-preview.sploosh.ai> at 09:17 UTC. GitHub emails a failed run, and its screenshots and traces are
attached to the run as `smoke-failures`. To run it by hand: Actions, Nightly Smoke Test, Run workflow, with an
optional test name filter.

## Adding a game

Add a line to `games.js`. Finished games keep the same data. An upcoming game only has its teams checked;
once it has been played, give it a `score` and its `ending`.
