# Roadmap

**Written:** 2026-11-25, carried over from items 5 to 7 of the `sploosh-ai-web` roadmap.

## 1. Analytics

Decided 2026-11-28, replacing the 2026-11-25 decision to have none: PostHog, in the series listed in
[analytics](../deployment/analytics.md).

## 2. VM disk

The VM disk is shared (see [Disk space](../deployment/oracle-vm.md#disk-space)). Deploys already prune
untagged images and old build cache.

- Add a report of current disk use, and **ask Rob before any wider cleanup**
- The lasting fix is a larger boot volume in the OCI Console, then growing the filesystem
- Optional: a weekly cleanup timer, once Rob approves running it unattended

Reading on 2026-11-28, nothing changed: `/` is 20 GB of 30 GB used (66%), 11 GB free. This project's rootless Docker
holds 443 MB of images and 68 MB of build cache, and its home folder 461 MB. The rest is the system and CIP, which
this deploy user cannot see. No cleanup is needed now.

## 3. Later

- ~~Uptime monitoring for the public sites~~ (done 2026-11-25: [monitoring and analytics](../deployment/monitoring-and-analytics.md))
- Major dependency upgrades, one PR each (check Next.js support before TypeScript 7)
- ~~Convert any remaining `<img>` tags to `next/image`~~ (done 2026-11-28, except the generated social images, which require `<img>`)
- ~~Remove old local branches, after checking they are merged~~ (done 2026-11-28)

## 4. Footer version card

This app's footer card is the reference for `sploosh-ai-web` and Furball Frenzy: `vX.Y.Z`, `Released YYYY.MM.DD @ time`
in the visitor's time zone, and a link to the repository. Keep the three reading the same way.

## 5. Separate deploy workflows ✅

Done 2026-11-28: Main Branch Merge starts [Deploy Preview](../deployment/oracle-vm.md#automatic-deploys-from-github-actions),
so each deploy shows as its own run in the Actions list.

## 6. Tell visitors a new version is available ✅

Done 2026-11-28: an open tab asks `/api/version` when it comes back into view, when its window regains focus,
and every ten minutes while visible. A newer version shows a bar with Refresh and Later. It never reloads by itself. Only tabs that
loaded this version or a later one can show it.

## 7. Export the shot chart as shown ✅

Done 2026-11-28: **Export shot chart** previews the chart as filtered, with a small or large scorebug and an optional
legend and team stats, then saves SVG, PNG, or JPG. Both the preview and the download send PostHog events.
Add PDF if annotations or notes are ever kept with the chart.

## 8. Share a play

Done 2026-11-28: every play card and shot detail has a Share button. A link opens on that play, highlighted, and a goal
link opens its replay muted. The gear in the sidebar holds analytics switches.

A shared play previews with its own social card and headline.

**Share view** on the shot chart and play-by-play keeps their filters in the link.

## 9. Feedback from visitors ✅

Done 2026-11-28: **Report a bug or send feedback** under the gear emails the message through Postmark. See
[feedback](../deployment/feedback.md).

## 10. Updates signup ✅

Done 2026-11-28: **Get updates and surprises** opens a Flodesk form, with a thank-you page at `/thanks`. See
[Flodesk](../deployment/flodesk.md).

## 11. Before the promo video

Decided 2026-11-28: all of these land first, in this order.

1. ~~Upgrade Next.js to the latest and apply the security audit fixes~~ (done 2026-11-28: Next.js 16.4.6, production audit
   clean). Node is already on the latest LTS
2. ~~Major dependency upgrades, one PR each~~ (done 2026-11-28, including Tailwind 4, Vitest 5, and TypeScript 6).
   ESLint 10 waits on the Next.js lint plugins, and TypeScript 7 waits on typescript-eslint
3. ~~Switch remaining `<img>` tags to `next/image`~~ (done 2026-11-28)
4. ~~Remove old local branches once confirmed merged~~ (done 2026-11-28)
5. ~~VM disk report~~ (done 2026-11-28, section 2)
6. Decide whether the repository stays public or goes private
7. ~~Returning visitors, counted per browser~~ (done 2026-11-28: a Welcome back greeting and `since_last` in analytics)
8. ~~A Sploosh-branded "What's new" page that invites a signup, without requiring it~~ (done 2026-11-28: `/whats-new`; set
   `PROMO_VIDEO` in `lib/whats-new.ts` once the video exists)
9. Check on a real phone: share sheet, replay autoplay, chart downloads, and a real signup
10. Check how a shared play previews in Messages, Facebook, and X
11. ~~Sample more games for penalty or incident video clips~~ (done 2026-11-28: 60 games, 1,077 videos, none)

Then the promo video, MP4, and animated GIF, maybe with the Kraken Bear.

## 12. Smoke test and share cards ✅

Done 2026-11-30:

- `ALLOWED_DEV_ORIGINS` for testing from other devices
- One-line branding on share cards, a rink-first game card, and a matching play card with shots on goal
- Centered scores and zoomed rinks on phones, wrapped standings on tablets
- A Playwright [smoke test](../../e2e/README.md) with a watch mode

Next: run the smoke test against the live site on a nightly schedule.

