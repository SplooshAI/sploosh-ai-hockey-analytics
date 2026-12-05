# Sploosh.AI Hockey Analytics

A Next.js app in `apps/sploosh-ai-hockey-analytics`, deployed as a Docker
container on an Oracle Cloud VM behind a Cloudflare Tunnel
(`docs/deployment/oracle-vm.md`). Live at <https://hockey-preview.sploosh.ai/>.

## Critical, every change: tests, mobile, analytics

Work is not done, and a pull request is not ready, until all three are true. None is optional or a follow-up.

1. **Tests.** New logic and new controls have a Vitest test, and `npm test` and lint have been run.
2. **Mobile and responsive.** The responsive pass below is done and the screenshots looked at.
3. **PostHog.** Every new page, flow, or control sends its events, documented and tested, with the privacy
   page updated, or the PR says why none are needed.

Say plainly in the PR anything that was not checked, such as Safari or a real phone.

After a change to how games, filters, export, or sharing work, run the smoke test (`e2e/README.md`).

**Tell visitors.** A change they would notice gets an entry at the top of `apps/sploosh-ai-hockey-analytics/lib/releases.json`
in the same pull request. It feeds the new version notice, the welcome back greeting, and What's new.
Write the title for someone who has never seen the code: say what they can now see or do, and where, in everyday words.
The notice and greeting show only the title, so it has to make sense on its own.

## Install and run in Docker, always

Use **this project's own Docker Compose setup** for every dependency install, test run, build, upgrade, and local run.
Never run them with `npm` on the host, and do not make one-off containers on the side.

- Start: `npm run docker:up` (or `docker:up:detach`). Rebuild after dependency changes: `npm run docker:build`. These
  scripts only drive Docker Compose.
- Run anything else inside the app service:
  `docker compose -f docker/sploosh-ai-hockey-analytics/development/docker-compose.yml -p sploosh-ai-hockey-analytics-dev exec sploosh-ai-hockey-analytics-app npm test`
  (the same for `npm run lint`, `npx tsc --noEmit`, and `npm install <package>`, which updates the mounted
  `package.json` and lockfile).
- To revert an upgrade, restore those two files and rebuild.
- If the container cannot do something, add it to the Docker setup rather than working around it.

## Mobile first, always

- Design for a phone first (375 x 812), then tablet (768) and desktop (1280 and up).
- Before every UI pull request, screenshot every page and state you touched at 320, 375, 768, and 1280.
- No sideways scroll (check it in the browser), tap targets at least 44 px, text readable without zooming.
- A handful of related buttons stays on one line on a phone.
- Check Safari as well as Chrome for video and clickable areas, or say it was not checked.
- No decorative chips: anything shaped like a button or chip must do something.

## Analytics is part of every feature

- Plan the events with the feature and ship them in the same PR, through `lib/analytics.ts` only.
- Say what question each event answers. Send allowlisted values only, never free text, the raw address
  bar, or personal data.
- Add the page path to `routes` for a new page.
- Update `docs/deployment/analytics.md`, the privacy page when collection changes, and the tests.
- After deploy, verify the events in PostHog project 774446.

## Git workflow

- **Branch naming:** `YYYY.MM.DD/short-kebab-description`, dated the day the
  branch is created. Get the date from `date`, never from memory.
- **Never commit directly to `main`.** Branch off `main`, push, open a PR.
- **Commits are GPG-signed** and PR titles are semantic (`feat:`, `fix:`,
  `chore:`, `docs:` ...); the title decides the version bump. See
  `CONTRIBUTING.md`.
- Only commit code that has actually been run and verified.

## Screenshots in PRs

**Every PR that changes what a user can see needs before and after
screenshots, every time, even if the change looks small or cosmetic.**
Visible changes are anything under `apps/sploosh-ai-hockey-analytics/` in
`app/`, `components/`, `hooks/`, `lib/`, `public/`, or the build config.

- **It is automatic.** The `PR Screenshots` workflow
  (`.github/workflows/pr-screenshots.yml`) builds `main` and the PR head in
  parallel, captures only shots mapped to changed files in
  `scripts/pr-screenshots/shots.json`, and writes a before/after table into the
  **Screenshots** section of the PR description (between
  `<!-- pr-screenshots:start -->` and `<!-- pr-screenshots:end -->`; it is
  replaced on every push and leaves the rest of the description alone). The
  table labels the columns before and after. Screenshots belong in the
  description, not buried in a comment. Do not
  attach images by hand unless the workflow cannot show the change.
- **A change with no visible effect** (a refactor, a dependency bump, docs, a
  deploy script) gets the `no-visual-change` label instead.
- **Add a focused shot to `shots.json`** when a PR changes something the
  existing shots do not show (a new route, a state that needs a specific
  game). Set its `paths` to the files that should select it; use `localStorage`
  and `beforeWaitFor` when the UI needs a specific state.
- **Always against live data and a fresh build.** Never screenshot a stale
  build, a cached image, or a copy made only for a preview: the shot must show
  what the code produces right now. The scripts always build from source.
- **When opening a PR**, check the description before calling it done: if the
  change is visible, the screenshots block must be there (wait for the
  workflow, or use the `pr-screenshots` skill
  (`.claude/skills/pr-screenshots/SKILL.md`) to capture and publish the same
  before/after yourself and paste the table in). If it is not visible, the
  `no-visual-change` label must be on the PR. The section heading is
  `## Screenshots`; the table carries the before/after labels.
- **Images are linked by commit SHA**, from the never-deleted
  `pr-screenshots` branch, not by branch name or relative path. A relative
  path does not render in a PR, and a branch-name link turns into a 404 when
  the branch is deleted.
- **Then show Rob the real thing** (the running app, or the screenshots)
  before calling the PR done. A screenshot Claude looked at itself is not the
  same as Rob having seen it.

## Claude sets up PostHog

**Claude does all PostHog setup in this project, end to end. Never hand those steps to Rob.** (Rob, 2026-11-29)

1. Create the project in the Sploosh.AI organization on US Cloud, turn on **Discard client IP data**, and confirm
   every product has a $0 billing limit.
2. Wire the project token through this repo's script or variable, deploy, and verify live events arriving.
3. Build the "how people use it" dashboard, and add charts as new events ship.

The pattern, shared with the Sploosh.AI website, Furball Frenzy, Hockey Analytics, and the Coordination
Intelligence Platform: capture on the live host only, no cookies, person profiles, session recording, or
autocapture, an opt-out with `?analytics=off`, Do Not Track respected, allowlisted values only and never anything
a person typed, a privacy page kept current, and events, tests, and docs in the same PR as the feature. This
repo's analytics doc records what it actually does today.
