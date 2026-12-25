# Tell the family

## Sub-features
- Type in the family chat
- Speak: Dictate writes it down
- Hear yourself in another language in your own voice

## How to get to it (user POV)
"Tell family" in the bar, or type the news into "Ask me" and press Send in the chat.

## Driving it with Playwright
`npm run verify -- tell-typed tell-voice` (from `app/`). Works when: "This is on tonight’s TV" (or "will play on your family’s TV") and the story shows when watched as someone else.

## Gotchas
- The news is never shown to the person it is about.
- Big news (engagement, baby, illness) waits for a yes: no journey yet.
- Photo upload and WhatsApp export import have no journey yet.
