# Updates signup with Flodesk

**Subscribe to Sploosh.AI: Hockey Analytics updates and surprises**, beside the header on the games page, in other pages' footers, and under the gear, opens the Flodesk form `6b0b63c50d596143bd0f6860`
(public by design, in `lib/updates.ts`), which adds people to the segment **INTERESTED: Hockey Analytics**.

- Nothing loads from Flodesk until the button is pressed. No email address touches this app.
- In Flodesk: double opt-in is on, the separate consent checkbox is off (its wording cannot be changed), the button
  and heading use the Sploosh colors, and success redirects to
  `https://hockey-preview.sploosh.ai/thanks`.
- Flodesk's privacy link is off for this form, because its privacy text is shared and describes Furball Frenzy.
  The link under the form in the app points at `/privacy`.
