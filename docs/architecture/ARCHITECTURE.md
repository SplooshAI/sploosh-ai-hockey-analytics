# Architecture - Sploosh.AI Hockey Analytics

**Last updated:** 2026-11-30. The living description of the system. [CURRENT_STATE.md](CURRENT_STATE.md) is a
snapshot from January 2026.

A Next.js (App Router) and React app in TypeScript, in `apps/sploosh-ai-hockey-analytics`. It shows NHL games
from the public, undocumented NHL EDGE API. It has no database.

## System

```mermaid
flowchart LR
    V([Visitor's browser]) -->|pages and /api| CF[Cloudflare Tunnel]
    CF --> APP[Next.js app<br/>Docker on the Oracle VM]
    APP -->|game, scores, standings| NHL[(api-web.nhle.com)]
    APP -->|feedback email| PM[Postmark]
    V -->|logos and artwork| ASSETS[assets.nhle.com]
    V -->|goal replays| BC[Brightcove player]
    V -->|usage events, live host only| PH[PostHog]
    V -->|updates signup| FD[Flodesk]
    CRAWL([Messages and social sites]) -->|link preview| CF
```

## A game page

The page asks its own `/api/nhl/*` routes, which ask the NHL. The browser keeps the last good answer for a game
and shows it if a refresh fails. When the NHL answers 429, the page says so and retries by itself. Live games
refresh every 20 seconds.

The games list is one request. The server adds each game's special event and arena city, which the scores feed does
not send, and keeps them for six hours (`lib/api/nhl-edge/server/game-details.ts`). A game page asks for records
and standings once.

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as App server
    participant N as NHL API
    B->>A: GET /?gameId=
    A-->>B: Page with the game's preview tags
    par The game
        B->>A: /api/nhl/play-by-play and game-center
        A->>N: play-by-play and landing
    and The sidebar
        B->>A: /api/nhl/scores?details=1
        A->>N: score, plus landing per game at most every few hours
    end
    B->>A: /api/nhl/scores and standings for the game's date
    A->>N: score and standings
```

The `/api/nhl/*` routes share answers in memory (`lib/api/nhl-edge/server/shared.ts`), because the NHL limits how
often the server may ask and every visitor shares that limit.

```mermaid
flowchart TD
    R[Request to /api/nhl] --> F{Fresh answer kept?}
    F -->|yes| OUT[Reply]
    F -->|no| P{Same request already out?}
    P -->|yes| WAIT[Wait for it] --> OUT
    P -->|no| N[Ask the NHL]
    N -->|answer| K[Keep it: 10 seconds live,<br/>an hour when finished or standings] --> OUT
    N -->|429 and an older answer| OUT
    N -->|other failure| ERR[Pass the error on]
```

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Games sidebar and the selected game (`?gameId=`, `?event=`, view filters) |
| `/whats-new`, `/privacy`, `/thanks` | New features, privacy and analytics, signup thank-you |
| `/demo`, `/demo/scorebug-lab` | Development pages |
| `/api/nhl/play-by-play`, `game-center`, `scores`, `standings` | Proxy to the NHL |
| `/api/share-image` | Draws the social card for a game or a play |
| `/opengraph-image`, `/twitter-image` | The card for the app itself |
| `/api/team-logo` | Team logos for exports |
| `/api/version` | Lets an open tab learn of a new release |
| `/api/feedback` | Sends feedback through Postmark |

## Share cards

```mermaid
flowchart TD
    R["/api/share-image?gameId&event"] --> C{In memory and fresh?}
    C -->|yes| OUT[PNG 1200x630]
    C -->|no| F[Play-by-play from the NHL]
    F -->|failed| HOME[Redirect to /opengraph-image]
    F --> E{Known play?}
    E -->|yes| PLAY[PlayCard: score bug with shots on goal,<br/>details, zoomed rink, brand footer]
    E -->|no| GAME[GameCard: score bug, full-rink shot chart,<br/>Zamboni before puck drop, brand footer]
    PLAY --> OUT
    GAME --> OUT
```

Every share card and shot chart export closes with the same footer as the main score bug. Its shape is in
`lib/brand-ribbon.ts`; `app/api/share-image/brand-ribbon.tsx` draws it on cards and `lib/shot-chart-export.ts` in
SVG, PNG, and JPG files. The app's own link image is the robot and name already, so it has no footer.

Cards are kept 30 seconds for a live game and an hour for a finished one, at most 100 (`lib/share-image-cache.ts`).

## Code map

| Where | What |
| --- | --- |
| `app/home.tsx` | Loads the selected game, rate-limit retry, cached fallback |
| `components/features/games` | Sidebar list and date picker |
| `components/features/game-header` | Score bug, standings, QR codes |
| `components/features/shot-chart` | Chart, filters, statistics, export, replay |
| `components/features/game-timeline` | Play cards, score at each play, zoomed rink |
| `components/features/hockey-rink` | Rink drawing |
| `components/shared` | Sharing, updates signup, settings, analytics switches, version notice |
| `lib/api/nhl-edge` | Endpoints, server client, types |
| `lib/play-share.ts`, `lib/game-share-card.ts` | What a card or preview says |
| `lib/analytics.ts` | Every PostHog event |

State is React state, the address bar, and `localStorage` for preferences.

## Delivery

```mermaid
flowchart LR
    PR[Pull request] --> CHK[Build, tests, title,<br/>before and after screenshots]
    CHK --> M[Merge to main]
    M --> VB[Version bump PR,<br/>merged automatically]
    VB --> D[Deploy Preview]
    D --> VM[Oracle VM, rootless Docker,<br/>app and cloudflared]
    SMOKE[Smoke test, run by hand] -.-> VM
    UR[UptimeRobot] -.->|every 5 minutes| VM
```

## Testing

- Vitest and Testing Library, beside the code ([TESTING.md](TESTING.md))
- A Playwright smoke test of the running app ([e2e/README.md](../../e2e/README.md))

## Related

- [Oracle VM deploy](../deployment/oracle-vm.md), [Cloudflare Tunnel](../deployment/cloudflare-tunnel.md)
- [Analytics](../deployment/analytics.md), [monitoring](../deployment/monitoring-and-analytics.md)
- [Feedback](../deployment/feedback.md), [Flodesk](../deployment/flodesk.md)
- [NHL API reference](https://github.com/Zmalski/NHL-API-Reference), community maintained
