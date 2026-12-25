# Design language

The home is pixel art. The TV is a family news channel. Panels are warm paper on top of both.

## Tokens
Defined once in `app/src/design.css`: brand maroon, marigold accent, paper surface, night-blue stage, three corner radii, three shadows and two speeds. New styles use these names instead of new values.

## TV
- Each kind of story is a programme with its own name, colour, motif and badge (`app/src/core/programmes.js`). A new story type gets an entry there.
- The person behind the news is on screen as a framed portrait with their name (`app/src/ui/channel.js`).
- Screens with no photo show the studio and the family who sent tonight's news.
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
