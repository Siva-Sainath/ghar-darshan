# Architecture

React 19 and Vite, no 3D, no game engine. Rules are plain tested functions; screens only read the store and ask.

```mermaid
flowchart LR
  subgraph In[What the family does]
    M[Mic] --> H[api/hear<br/>Saaras] --> Q[api/route<br/>Sarvam Prism]
    T2[Typed words] --> Q
    Q --> R[core/decide.js<br/>action to screen<br/>core/intent.js when offline]
    C[Family chat line] --> N[core/newsroom.js<br/>chat or news]
  end
  subgraph Core[Rules, pure and tested]
    N --> S[safety · factcheck · plain]
    N --> F[feed.js<br/>not about you]
    F --> B[bulletin.js<br/>consent, taste, order]
  end
  B --> D[director.js<br/>one owner of what is on air]
  D --> A[voice/<br/>recording, phone voice, or captions]
  R --> ST[state/store.js<br/>saved on this device]
  ST --> UI[cards/ and ui/<br/>TV, radio, silent TV, chat]
  ST --> W[iso/home.js<br/>one cut-open room on a canvas]
  W --> Art[art/<br/>sprites drawn in code]
  W --> Sp[ui/Home.jsx<br/>a real button over each thing]
  D --> UI
```

## Folders in `app/src`
| Folder | What it owns |
|---|---|
| `core/` | Product rules. No React, no browser, no drawing. Run with `node --test` |
| `data/` | Four made-up families, their stories, reactions, room contents and welcome lines |
| `state/` | One store, saved in `localStorage` |
| `voice/` | One call to say a line; small original sounds made with Web Audio |
| `iso/` | The five rooms in four home styles: drawing, what is where, the slide between rooms, the zoom into the TV |
| `art/` | Palette and sprite drawing. All art is original and drawn in code |
| `cards/`, `ui/` | The panels and the frame around the house |

## One family at a time
`core/families.js` gives every family the same shape: people, family words, relations, stories, clocks, who is in which room.
The Raichands come from `data/raichand.json` with recordings; the other three and a typed-in family are built from their names
and roles. A relation is only stated when the roles make it certain. Saved things are kept apart for each family.

The canvas has no click handling. It reports where things are (`onSpots`) and `ui/Home.jsx` lays buttons over them, at least
48px each way, so touch, keyboard and screen readers all work.

## From words to the screen
`core/decide.js` takes the words and Prism's `{action, sure}` and returns what to do. It draws nothing, so any view can call it.
- `sure` 0.7 or more: do it. 0.4 to 0.7: ask "Did you mean ...?" with one button. Below that, or `cannot`: say what the home can do.
- Names and dishes are picked from the words themselves.
- A request for something not built says so and offers something that is.
- If the server can't be reached, `core/intent.js` matches the words on the device.
- The mic records until a pause or a second tap, 15 seconds at most. If hearing fails, the next tap uses the browser's own recognition where it has one.

## How one message becomes a story
```mermaid
sequenceDiagram
  participant P as Family member
  participant Ch as Chat
  participant N as Newsroom
  participant T as Director
  participant O as Someone else's TV
  P->>Ch: "Booked it. Home on Sunday."
  Ch->>N: one message
  N->>N: news? kind? who is it about? big news?
  alt ordinary chat
    N-->>Ch: stays in the chat
  else news
    N->>T: story, hidden from its subjects
    T->>O: told aloud, with captions
  end
```

## Voices
- Lines are recorded ahead with Sarvam Bulbul (`bulbul:v4-flash`); the cast is in `voice/cast.json`.
- `scripts/record.mjs` records only changed lines. `scripts/listen-back.mjs` sends each recording to Saaras and compares it with the script.
- Playback order: recording, then the phone's own voice, then captions with reading time.

## Server
`app/api/hear.js`, `route.js` and `cook.js` reach Sarvam through `api/_sarvam.js`, the only place the key is used.
`cook.js` sends the recipe and one question to `sarvam-105b-conversations` and keeps two sentences. Allergy, illness
and food safety are refused by `core/cooking.js` before any call. The Vite dev server runs them locally.

## Notices
`core/notify.js` decides what may be said (pure, tested); `state/notifying.js` shows it through `public/sw.js`.
There is no push server: nothing arrives once the app is fully closed.

## Not built yet
Push when the app is closed, live writing and speaking of new lines, a stored spending cap (today's brake is per running server), real device and tracker
connections, wrapped gifts, two people at once, and deployment. Today everything is saved on one device.
