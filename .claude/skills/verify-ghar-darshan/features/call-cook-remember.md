# Before you call, cooking and memories

## Sub-features
- A question and one line in their language (Mayura, Bulbul)
- Cooking steps with questions (105B)
- Read a photographed letter (Document AI, 105B, Bulbul)

## How to get to it (user POV)
More > Call; say "I am cooking dal"; walk to Memories with the side arrows.

## Driving it with Playwright
`npm run verify -- before-call cook memory-read` (from `app/`). Works when: The line is shown with "Hear it slowly"; the answer appears under the step; "What the page says" shows the words.

## Gotchas
- The made-up families get a practice call.
- Pranks, chai, Moti’s courtyard, gifts and invites have no journey yet.
