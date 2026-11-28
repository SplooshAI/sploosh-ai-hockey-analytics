# Analytics

PostHog US Cloud, project [774446](https://us.posthog.com/project/774446/home), "Hockey Analytics".
Client IP discard is on.

## Turning it on

Copy the write-only project token from the
[project settings](https://us.posthog.com/project/774446/settings/project), then run
`npm run deploy:posthog-token`. It saves `HOCKEY_POSTHOG_TOKEN` to `.env.deploy` and to the
`hockey-preview` GitHub environment variable. The next Deploy Preview run builds it into the app. Clear the variable and
deploy again to turn collection off.

## What is sent

Events go straight to the capture endpoint from `lib/analytics.ts`, without the browser SDK,
cookies, person profiles, session recording, the raw address bar, or a Referer header.
Capture happens only on `hockey-preview.sploosh.ai`. Visitors can turn it off on `/privacy` or
with `?analytics=off`, and Do Not Track is respected. The visit ID lives in memory only.

| Event | When | Properties | Question |
| --- | --- | --- | --- |
| `$pageview` | `/` or `/privacy` is opened | `entry` (`default`, `game`, `date`), `has_tz`, `$pathname`, `$current_url` | Plain address, or a game or date link? |
| `game_viewed` | A game loads, once per opening, refreshes excluded | `via` (`link`, `sidebar`), `game_id`, `game_date`, `away`, `home`, `game_state`, `gamecenter_url`, `$screen_name` | Which games get opened, and live, final, or upcoming? |
| `date_changed` | The visitor changes the date | `via` (`arrow`, `calendar`, `today`, `first_game`), `date`, `days_from_today`, `$screen_name` | Which dates get browsed? |

URL / Screen reads `2026.11.28 TOR @ NYR (#2026020182) - TOR 2 / NYR 0 (13:38 - 1st)` for a game, with the
score and clock as they were when the event was sent, and `2026.11.28 games` for a date.

## Planned

1. Replays: `replay_opened`, `replay_failed`, `shot_detail_opened`
2. Filters and sections: `filter_changed`, `section_viewed`
3. Sharing and links: `share_qr_opened`, `outbound_link_opened`
4. A dashboard for the questions above

## After a deploy

Open the live site, confirm the `$pageview` appears in project 774446, then turn the switch off
on `/privacy`, reload, and confirm nothing more is sent.
