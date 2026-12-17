# Feedback email

**Report a bug or send feedback** under the gear posts to `/api/feedback`, which emails the message through Postmark.
Addresses and the token stay on the server.

## Set up once

1. In Postmark, copy a Server API token. The sender address must be one Postmark has verified.
2. `npm run deploy:feedback -- from@address to@address` (the second address is optional).
3. `npm run deploy:sync`, which copies `.env.deploy` to the VM.
4. `npm run deploy`, or let the next merge deploy, so the container picks up the settings.

Without the settings the form says it could not send.

## Limits

3000 characters, a hidden trap field, 5 messages per sender per 10 minutes, and 100 a day. The counts live in
memory and reset when the app restarts. Messages and addresses are never logged.

## The Contact page

`/contact`, linked from the footer of every page, is the same pipeline with a page of its own: pick **Bug**,
**Feature request**, **Feedback**, or **Other**, then an optional name, email, and subject, and the message. The gear's
**Report a bug or send feedback** sends the same kinds to the same `/api/feedback`. `/contact?kind=bug` opens with a kind
already chosen. The email starts with `Name:` and `Reply address:` (or "not given" for each), then the message, then the page details. When an address is given it is also the email's Reply-To, so answering the email answers the sender. The subject line of the email is `Hockey Analytics: <kind>` and ` - <subject>` when one is given.

PostHog counts `feedback_sent` with the kind and where it was sent from (`contact_page` or `settings`), never any of
the words, the name, the subject, or the address (`docs/deployment/analytics.md`).

## Try it on this computer

The local app sends nothing until it has the same settings as the live one. Put the three values in the shell that
starts Docker, under the names `.env.deploy` uses, then start the app. Never write them into a file in the repository:

```sh
export HOCKEY_POSTMARK_TOKEN=... HOCKEY_FEEDBACK_FROM=... HOCKEY_FEEDBACK_TO=...
npm run docker:up
```

`apps/sploosh-ai-hockey-analytics/.env.example` lists the names the app reads: `POSTMARK_API_KEY`,
`FEEDBACK_FROM_ADDRESS`, and `FEEDBACK_TO_ADDRESS`. Without them the forms answer "That did not send."
