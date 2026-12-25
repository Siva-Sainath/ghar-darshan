# Architecture

React 19 and Vite, no 3D, no game engine. Rules are plain tested functions; screens only read the store and ask.

```mermaid
flowchart LR
  subgraph In[What the family does]
    V[Voice or typing] --> R[core/intent.js<br/>words to a room]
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
  ST --> W[world/engine.js<br/>canvas house and people]
  W --> Art[art/<br/>sprites drawn in code]
  D --> UI
```

## Folders in `app/src`
| Folder | What it owns |
|---|---|
| `core/` | Product rules. No React, no browser. Run with `node --test` |
| `data/` | The sample family, stories, reactions, help people and welcome lines |
| `state/` | One store, saved in `localStorage` |
| `voice/` | One call to say a line; small original sounds made with Web Audio |
| `world/` | Room map, path finding, canvas engine, paint-in arrival |
| `art/` | Palette and sprite drawing. All art is original and drawn in code |
| `cards/`, `ui/` | The panels and the frame around the house |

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

## Not built yet
Server functions for live Sarvam calls (Saaras listening, 105B writing, Bulbul speaking new lines), a spending cap that keeps
400 credits for judges, shared data across devices, and deployment. Today everything is saved on one device.
