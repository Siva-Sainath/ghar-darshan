---
name: verify-ghar-darshan
description: Prove a change to Ghar Darshan (React web app with Sarvam AI) by driving it in a real browser on phone and laptop, checking the look, the speed and the Sarvam wiring. Use after any change in app/, before a commit or a demo.
---
# Verify Ghar Darshan

Every change goes round this loop. Do not call it done until each step has been looked at.

1. **Change** one thing.
2. **Rules:** `npm test` (plain tested code in `core/` and `api/`).
3. **Product:** `npm run verify -- <journey> --viewport=phone,desktop` for the journeys the change touches.
4. **Designer's look:** open the screenshots and judge them (list below).
5. **Engineer's look:** `npm run perf` if anything that draws, loads or animates changed.
6. **Before a commit or demo:** `npm run check` runs all of it (about 5 minutes).

All commands run from `app/`.

## Launch
    npm ci
    npx playwright install chromium     # once per machine
    npm run verify -- --list
Nothing else to start: `verify/run.mjs` starts its own dev server on a free port for each journey, with a fresh browser profile, so runs never share data. `npm run perf` builds and serves on port 5197. It is ready when journeys start printing `pass` or `FAIL`.

## Doctor
    git status --short && node -v        # Node 22 or newer
    npm test                             # if this fails, fix it before driving
    npm run verify -- ask-home           # about 5 seconds; proves browser, server and api/ all work
If a run dies with "another Vite preview process", a preview you started is still running: stop that process by its id.

## Drive
Journeys are in `verify/journeys.mjs`, helpers in `verify/lib.mjs`. They use what a person uses: button names, the `#prompt` box, `#line` in the chat, `.tvwords` for the TV. Add a journey there when you add a feature, and a file in `features/`.

`comeHome()` seeds a returning person in storage to skip the welcome. That is setup only; `first-visit` covers the welcome itself.

The mic is Chromium's fake device (a beep). It proves recording and upload, not that words are understood.

## Sarvam: two modes
- **Stand-in (default, free).** `verify/fake-sarvam.mjs` replaces `api.sarvam.ai` inside the dev server, so the real `app/api/*.js` run. It proves each feature reaches the right product with the key. It does **not** prove Sarvam accepts the request or answers well.
- **Live (spends credits).** `npm run verify -- <journey> --live` with `SARVAM_API_KEY` in the environment or `app/.env.local`. Journeys must be named; never loop it. The credits kept for judges must not be spent on testing. About: `tell-typed` under ₹1, `tell-voice` about ₹1, `memory-read` about ₹1.

The report lists the products reached. All eight should appear after a full run: Bulbul, Dictate, Document AI, Mayura, Saaras, Sarvam 105B, Sarvam Prism, Voice cloning. A missing one means a feature came unwired.

Before changing a request in `api/`, read the current page at https://docs.sarvam.ai (index: `/llms.txt`, add `.md` to a page). `sarvam-105b-conversations`, `en-IN` for cloning and Document AI `/results` are all documented, though they look odd.

## Evidence
`app/verify/evidence/<time>-<commit>/` (not committed): a numbered screenshot after every step, `report.md`, and `report.json` with each Sarvam request. `perf-*.json` sits beside it. A proof is the screenshots of the action and of its result, plus the report line.

### The designer's look
Open the phone screenshots first, then desktop. For each screen ask:
- Is the one thing to do next obvious within three seconds?
- Can an elder read it: size, contrast, nothing clipped or hidden behind the bottom bar?
- Does the family TV, portraits and words belong to the same family and the same story?
- Does it match `docs/DESIGN.md`?
The report's "Design flags" (small targets, sideways scroll, unnamed controls) should not grow. `npm run e2e` adds accessibility and screenshot comparison.

### The engineer's look
`npm run perf` prints each number against `verify/perf-budget.json` and fails when one is over. The processor is slowed four times and drawing is in software, so compare runs, not with a real phone. `...TapMs` is tap to painted screen. If you make something faster, lower its budget.

## Cleanup
Journeys close their own server and browser. `perf.mjs` stops its own preview. Evidence stays; delete `app/verify/evidence/` only when nobody needs it.
