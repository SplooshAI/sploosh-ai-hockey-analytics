# Sploosh.AI: Hockey Analytics

Follow NHL games with live scores, interactive shot charts, and play-by-play.

**Live:** <https://hockey-preview.sploosh.ai/> · [What's new](https://hockey-preview.sploosh.ai/whats-new)

## Features

- Score bug with shots on goal, records, and standings
- Shot chart with filters, and export to SVG, PNG, or JPG
- Play-by-play cards with the score and shots at each moment, a zoomed rink, and goal replays
- Share a game, a play, or a filtered view, each with its own preview card

## Open the app

On macOS, one command opens the GitHub repo, the deployed site tabs, and the app’s PostHog project in your default browser.

```bash
npm run open
```

Open one destination at a time:

```bash
npm run open:repo  # GitHub repository
npm run open:web  # Live site
npm run open:posthog  # PostHog project
```

## Quick start

Everything installs and runs in Docker. With Docker Desktop running:

```bash
npm run docker:up:detach
```

The app is at <http://localhost:3000>. Stop and remove it with `npm run docker:down`, rebuild from scratch with
`npm run docker:build`. Run tests and lint inside the app's container, as described in [CLAUDE.md](CLAUDE.md).

To test from a phone on the same Wi-Fi, set `ALLOWED_DEV_ORIGINS` in
`apps/sploosh-ai-hockey-analytics/.env.local` (see `.env.example`).

## Smoke test

```bash
npm run test:smoke
```

`test:smoke:live` checks the live site and `test:smoke:watch` lets you watch. See [e2e/README.md](e2e/README.md).

## How it fits together

```mermaid
flowchart LR
    V([Browser]) --> CF[Cloudflare Tunnel] --> APP[Next.js app in Docker] --> NHL[(NHL EDGE API)]
```

[Architecture](docs/architecture/ARCHITECTURE.md) · [Roadmap](docs/planning/ROADMAP.md) · [All docs](docs/README.md)

## Background

This project began on May 25, 2023, as a shot chart built on the NHL's previous stats API, which was retired on
November 7, 2023. It now runs on the NHL EDGE API.

**IMPORTANT:** The NHL Edge API is publicly available; however, it is
undocumented and subject to change. [@Zmalski](https://github.com/Zmalski)
has created an excellent repo at:

[https://github.com/Zmalski/NHL-API-Reference](https://github.com/Zmalski/NHL-API-Reference)

which is a fantastic guide for working with the NHL Edge API in your projects.

## Copyright & Attribution

### Sploosh.AI Hockey Analytics

© 2026 Sploosh.AI. All rights reserved.

This is an advanced hockey analytics and visualization platform developed
by Sploosh.AI. The platform provides innovative tools for analyzing NHL
game data, player performance, and team statistics.

### NHL Data Attribution

This application uses publicly available NHL and NHL EDGE data for
informational and analytical purposes. We are not affiliated with or
endorsed by the National Hockey League.

**Trademarks:** NHL, the NHL Shield, NHL EDGE, and the word mark and image
of the Stanley Cup are registered trademarks of the National Hockey
League. NHL and NHL team marks are the property of the NHL and its
teams. © NHL. All Rights Reserved.

All statistics and data displayed in this application are sourced from
publicly available NHL and NHL EDGE APIs. Proper attribution is
displayed in both the sidebar and footer of the application.

## Deployment

Merging to `main` bumps the version and deploys to the Oracle Cloud VM behind a Cloudflare Tunnel. See
[docs/deployment/oracle-vm.md](docs/deployment/oracle-vm.md).

## Version Control and Signed Commits

This project uses semantic versioning with automated version bumps
and requires signed commits. When a PR is merged to main:

1. The version is automatically bumped based on the PR title:
   - `feat!:` → Major version (breaking changes)
   - `feat:` → Minor version (new features)
   - All others → Patch version (fixes, docs, etc.)

2. A new PR is automatically created with:
   - Updated version numbers in all package.json files
   - Automated testing and validation
   - Auto-merge once checks pass

## Signed Commits

All commits must be signed. This includes:

- Manual commits from contributors
- Automated commits from GitHub Actions

The project uses GitHub's native commit verification:

- Contributors should [set up GPG signing](https://docs.github.com/en/authentication/managing-commit-signature-verification/about-commit-signature-verification)
  for their local environment
- GitHub Actions uses native GitHub commit verification

For more details on contributing, see [CONTRIBUTING.md](CONTRIBUTING.md).

### Testing GitHub Actions Locally

We recommend using [act](https://github.com/nektos/act) to test GitHub Actions
workflows locally before pushing changes if you are developing on a Mac.

The application does not have to be running in Docker to test the workflows,
but Docker Desktop must be running for the act tests to run and spin up
the necessary containers.

#### Prerequisites for macOS

- Homebrew
- Docker Desktop (must be running)

#### Installation

```bash
# Install act using Homebrew
brew install act

# Verify installation
act --version  # Should show 0.2.71 or higher
```

Note: Docker Desktop must be running before using act to test workflows locally.

#### Expected Test Results

1. Semantic PR Check Tests:
   - All tests should complete successfully except the "invalid" test
   - The invalid PR format test should fail with a clear error message

2. Version Bump Tests:
   - These will show git authentication errors locally
   - Messages like "Permission denied (publickey)" are expected
   - These workflows can only be fully tested in GitHub Actions environment
   - Local tests still verify the workflow syntax and basic functionality

#### What Each Script Tests

1. `test:workflows`
   - Runs all workflow tests in sequence
   - Tests valid PR titles, invalid formats, and breaking changes
   - Tests version bumping functionality
   - Provides detailed feedback for each test

2. `test:workflows:semantic`
   - Tests PR title validation only
   - Validates against conventional commit format
   - Checks for proper semantic versioning prefixes

3. `test:workflows:version`
   - Tests version bump workflow
   - Verifies proper version incrementing
   - Checks synchronization between package.json files
   - Note: Git operations will fail locally due to expected missing credentials
     (these will be available in the GitHub Actions environment)
