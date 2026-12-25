# Arrive and choose a family

## Sub-features
- Watch tonight’s news from the door
- Choose one of five families or type your own
- Four welcome steps, each skippable

## How to get to it (user POV)
Open the site. The door board has "Watch tonight’s news", "Choose a family" and "Just talk to me".

## Driving it with Playwright
`npm run verify -- first-visit watch-news` (from `app/`). Works when: The home is visible with the "Ask me" bar, or the TV is telling the first story.

## Gotchas
- Family rooms are drawn one at a time; pictures fill in over a few seconds. Building them all at once froze the page.
- "Just talk to me" (talking through the welcome) has no journey yet.
