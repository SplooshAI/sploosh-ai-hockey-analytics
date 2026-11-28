# Monitoring and analytics

**Last updated:** 2026-11-25

```mermaid
flowchart LR
    UR[UptimeRobot] -->|every 5 minutes| P[hockey-preview.sploosh.ai]
    UR -->|down or recovered| E([email alert])
```

## Uptime

UptimeRobot, HTTP checks every 5 minutes, email alerts. Monitored: `https://hockey-preview.sploosh.ai/`.
There is no separate public production address at this time.

## Analytics and error tracking

PostHog page views, see [analytics](analytics.md) for the events and what is never collected. No error
tracking.
