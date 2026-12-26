# Family TV, radio and quiet TV

## Sub-features
- Recorded stories with Next, Stop and reactions. With nothing new sent in: three stories, then one button
- After your own story, "Hear it as Dadi" (`hear-as-dadi`)
- The news in your own language
- Radio and no-sound TV

## How to get to it (user POV)
Door button, More > News, or say "what did I miss?".

## Driving it with Playwright
`npm run verify -- watch-news hindi-tv radio` (from `app/`). Works when: Captions change on each Next; in Hindi, 105B and Bulbul are reached.

## Gotchas
- The sample news in English plays from recordings, so it reaches no live Sarvam call.
- Translated stories are read by Tara alone; presenters speak only in English.
- Reactions have no journey yet.
