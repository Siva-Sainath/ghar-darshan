# Design language

The home is pixel art. The TV is a family news channel. Panels are warm paper on top of both.

## Tokens
Defined once in `app/src/design.css`: brand maroon, marigold accent, paper surface, night-blue stage, three corner radii, three shadows and two speeds. New styles use these names instead of new values.

## TV
- Each kind of story is a programme with its own name, colour, motif and badge (`app/src/core/programmes.js`). A new story type gets an entry there.
- The news is filmed inside the family's own house (`app/src/core/stage.js`, `app/src/ui/stage.js`): the room fits the story, the sender stands in it, anyone else the story is about stands with them, and the photo is a snapshot beside them. A picture somebody really sent keeps the whole screen, with the sender's framed portrait.
- While Tara tells a story that has a photo, the picture cuts to it: the pinned snapshot grows to fill the screen (a quiet or sensitive story cross-fades), drifts slowly, and goes back to its place when somebody else speaks. Their message stays up, and "Sample photo" sits just above it.
- Room pictures are baked into `app/public/rooms/`. After changing how the house is drawn, run `node scripts/bake-rooms.mjs` with the dev server up.
- Between shows the family who sent tonight's news stands in the living room.
- Opening the TV shows a short burst of static. It is skipped when the person asks for less motion.

## Rules
- A button never leads nowhere. A made-up family member can be called as a practice call, and it says so.
- Sample photos are labelled, and the label is never covered.
- Text and controls meet WCAG 2.1 AA as far as axe can check it.

## Checks
- `npm test`: the rules in `core/` and `api/`.
- `npm run e2e`: builds the site, walks through it on a laptop and a phone, runs axe, and compares screenshots. The clock is fixed and motion is reduced.
- `npm run e2e:update`: run after an intended visual change, then look at the new images before committing. Baselines were made on Linux, so another system will show small differences.

The walkthrough does not cover the microphone, live Sarvam calls, sound, or languages other than English.
