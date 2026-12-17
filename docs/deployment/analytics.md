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

While the Device details choice is on, every event also carries `$device_type`, `$os`, `$browser`,
`$screen_width`, `$screen_height`, and, where the browser reports them truthfully, `$browser_version`, `$os_version`,
and `device_model` (`lib/device.ts`). Apple browsers never report a model, and desktop user agents repeat a frozen
system version, so those are left out. The user agent itself is never sent. Which devices are people using, and for what?

The gear in the sidebar and `/privacy` turn off all analytics, or one of: Browsing, Plays and replays, Sharing and
links, Return visits, Device details.

Automated browsers send nothing: anything that reports `navigator.webdriver` or a headless Chrome user agent, and the smoke test also blocks PostHog.

While Return visits is on, `$pageview` also carries `visitor` (`new`, `returning`) and `since_last` (`first visit`,
`same day`, `1-6 days`, `7-29 days`, `30+ days`), worked out in the browser by `lib/visits.ts`. No identifier is kept
or sent. It counts browsers, not people, and Safari may clear the record after about a week without a visit.

| Event | When | Properties | Question |
| --- | --- | --- | --- |
| `$pageview` | `/`, `/contact`, `/privacy`, `/thanks` or `/whats-new` is opened | `entry` (`default`, `game`, `date`), `has_tz`, `$pathname`, `$current_url` | Plain address, or a game or date link? |
| `nhl_rate_limited` | The NHL returns HTTP 429 while loading or refreshing a selected game | `endpoint` (`play_by_play`, `game_center`), `automatic_retry` | How often does NHL throttling affect game views, and does it persist after an automatic retry? |
| `game_viewed` | A game loads, once per opening, refreshes excluded | `via` (`link`, `sidebar`), `game_id`, `game_date`, `away`, `home`, `game_state`, `gamecenter_url`, `$screen_name` | Which games get opened, and live, final, or upcoming? |
| `date_changed` | The visitor changes the date | `via` (`arrow`, `calendar`, `today`, `first_game`), `date`, `days_from_today`, `$screen_name` | Which dates get browsed? |
| `shot_detail_opened` | A shot's details stay open for 0.8 seconds, once per shot per visit | `surface`, `event_type`, `period`, `event_id`, `game_id`, `game_date`, `away`, `home`, `team`, `player`, `sweater_number`, `time_remaining`, `away_score`, `home_score`, `$screen_name` | Which shots, teams, and players get a closer look? |
| `play_shared` | A play's Share button succeeds | `method` (`share_sheet`, `copied`), `replay` (the link opens the video), the same fields as `shot_detail_opened` | Which plays do people pass along, and from where? |
| `play_link_opened` | A shared play link shows its play | `replay`, the same fields as `shot_detail_opened` | Do shared plays bring people in? |
| `view_shared` | A Share view button succeeds | `surface` (`shot_chart`, `timeline`), `method`, game fields | Do people share filtered views? |
| `view_link_opened` | A shared view applies its filters | `surface`, game fields | Do shared views bring people in? What's new buttons that open a shot chart count too, see `whats_new_try` |
| `feedback_sent` | The Contact page or the feedback form under the gear is accepted | `kind` (`bug`, `feature`, `feedback`, `other`), `from` (`contact_page`, `settings`), never the words, name, subject or address | Is the form used, for what, and from where? |
| `promo_video` | The tour video starts or finishes, once each per page visit | `action` (`played`, `finished`), `place` (`home`, `whats_new`) | Is the tour watched, to the end, and where? |
| `updates_opened` | The updates signup is opened | `place` (`header` below the game score, `home`, `under_chart`, `under_stats`, `sidebar_top`, `sidebar_bottom`, `footer`, `settings`, `whats_new`) | Do people want updates, and where do they ask? Signups are counted in Flodesk, and `/thanks` page views show completions |
| `welcome_back` | The returning visitor greeting | `action` (`shown`, `opened`, `dismissed`) | Does the greeting bring people to the news? |
| `whats_new_try` | A What's new button that takes you to a change is used | `release` (the entry's id) | Which news gets people to try the change? |
| `replay_opened` | A replay is launched | the same, `surface` is `shot_chart` or `timeline` | Which replays get watched, and from where? |
| `replay_failed` | The player reports the video cannot play | the same | Which replays are broken? |
| `filter_changed` | A shot chart or timeline filter changes | `surface`, `filter` (`team`, `period`, `result`, `event_type`), `value`, `enabled`, game fields | Which filters get used? |
| `section_viewed` | A section stays on screen for a second, once per game per visit | `section` (`header`, `goalies`, `shot_chart`, `statistics`, `timeline`), `stage` (`before`, `during`, `final`), game fields | How far down a game do people get, and do they look at goalies before, during or after it? |
| `game_shared` | The Share button succeeds | `method` (`share_sheet`, `copied`), game fields | Do people share games, and how? |
| `shot_chart_export_previewed` | The shot chart export preview opens | `team`, `period`, `shots` (filters on the chart), game fields | Do people find the export, and leave without saving? |
| `shot_chart_exported` | A shot chart file is saved or shared | `method` (`share_sheet` on touch devices, `download`), `format` (`svg`, `png`, `jpg`), `scorebug` (`small`, `large`), `legend`, `stats` (included or not), `team`, `period`, `shots`, game fields | Which format, scorebug, and view do people save? |
| `share_qr_opened` | A share QR code is tapped or clicked, scans with another device are not seen | `kind` (`game`, `app`), `game_id` | Are the share codes used? |
| `outbound_link_opened` | A link to NHL, Sploosh.AI, or GitHub is followed | `target` (`nhl`, `sploosh`, `github`), `qr_code` | Where do people go next? |
| `update_notice_shown`, `update_notice_refreshed`, `update_notice_dismissed`, `update_notice_opened` | The new version bar appears, or a button or its What's new link is used | `from_version`, `to_version`, `changes` (how many are listed), `$screen_name` | Do open tabs get refreshed, and does naming the changes help? |

Every event also carries `app_version`.

URL / Screen reads `Link: NHL`, `Link: Sploosh.AI`, or `Link: GitHub`.

URL / Screen reads `2026.11.28 TOR @ NYR (#2026020182) - TOR 2 / NYR 0 (13:38 - 1st)` for a game, with the
score and clock as they were when the event was sent, and `2026.11.28 games` for a date.

For a play it reads
`2026.11.28 TOR @ NYR (#2026020182) - Replay: TOR goal, <player> (15:00 - 1st) - TOR 1 / NYR 0`,
with the time remaining and the score at that play. Player and team come from the public NHL feed
and describe the play, never the visitor.

## Dashboard

[Hockey Analytics - how people use it](https://us.posthog.com/project/774446/dashboard/2425797): how visitors
arrive, games opened, sections reached, filters used, dates browsed, replays watched and failed, replays by
player, and sharing and outbound links, over the last 30 days.

## After a deploy

Open the live site, confirm the `$pageview` appears in project 774446, then turn the switch off
on `/privacy`, reload, and confirm nothing more is sent.
