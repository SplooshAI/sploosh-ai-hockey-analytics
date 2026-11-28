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
