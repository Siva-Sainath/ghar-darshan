# Ask the home

## Sub-features
- Typed or spoken requests
- Prism picks one action

## How to get to it (user POV)
The "Ask me" box or the Speak button.

## Driving it with Playwright
`npm run verify -- ask-home ask-home-voice sarvam-down` (from `app/`). Works when: The bar shows "Heard: ..." and the right screen opens.

## Gotchas
- The stand-in picks actions by keyword, so it says nothing about Prism’s accuracy.
- With Sarvam down, word matching on the device takes over.
