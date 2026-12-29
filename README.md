# Ghar Darshan

**Say what happened at home. The house shows it, the family hears it, and somebody calls.**

Ghar Darshan is a web app for people who live away from their family. It turns small news from home into the family's own TV show.

- **Try it:** https://ghar-darshan.vercel.app (no login or test account needed, works on a phone). Tap "Watch tonight's news".
- **Watch it:** [demo video on YouTube](https://youtu.be/TlSbKYdDIh4). The problem, the solution and the app working.
- **Built for:** the Sarvam Year-End Hackathon, track "Call Family More", by Siva Bandi.

## Screenshots
| The house | News changes the house | The family TV | Video hello | Family radio |
|---|---|---|---|---|
| <img src="docs/screenshots/house.jpg" width="180" alt="A pixel-art family house with a Tap to talk button"> | <img src="docs/screenshots/sofa-torn.jpg" width="180" alt="The sofa is torn after the news that the dog tore it"> | <img src="docs/screenshots/family-tv.jpg" width="180" alt="The news on the family TV with a call button"> | <img src="docs/screenshots/video-hello.jpg" width="180" alt="Recording a video hello for one person"> | <img src="docs/screenshots/family-radio.jpg" width="180" alt="A big-button radio for anyone in the family"> |

## Why this exists
Calls from far away get short. You say "all good" and hang up. The small things, like what broke or who is visiting, never get told, and those are what make people want to talk.

## How it works
> **You (in London), by voice:** "The dog tore the sofa today."
> **The house:** the sofa is torn.
> **Family TV:** Tara reads the news to Dadi in her language, with a **Call Rahul** button.

1. **Say it.** Tap and talk, type, or send a picture.
2. **You choose who hears it.** Nothing goes until you do.
3. **It becomes news.** Sarvam writes it down, writes the story, checks it and translates it.
4. **The house changes** and the family TV plays it.
5. **They answer** with love, a laddoo, a chappal or their voice. Every answer ends in a call button.

You can also move around by voice ("go to the kitchen", "call Dadi"). The **family radio** is the simple way in: one screen with very big buttons, for anyone.

## Run it
You need [Node](https://nodejs.org) 22 or newer.

    git clone https://github.com/Siva-Sainath/ghar-darshan
    cd ghar-darshan/app
    npm install
    npm run dev        # open http://localhost:5180
    npm test           # no key needed

The sample families work without a key. For live Sarvam calls, [make a key](https://indus.sarvam.ai/key-management), copy `app/.env.example` to `app/.env.local`, put the key in it, and start `npm run dev` again. Git ignores that file.

To try it: tap **Tell family**, talk, tap **Stop**, choose who hears it, then **See it on TV**.

## System architecture
React 19 and Vite in the browser. Twelve small serverless functions on Vercel. Sarvam for hearing, writing, translating, speaking and reading. No agent framework: each step is a plain function.

```mermaid
flowchart TB
  subgraph BROWSER["Browser (app/src)"]
    UI["Screens: house, TV, radio<br/>ui/ cards/ iso/"]
    MIC["Mic, camera, speaker<br/>voice/"]
    CORE["House rules, pure functions<br/>core/"]
    STORE[("state/store.js<br/>localStorage")]
    UI --- MIC
    UI --> CORE --> STORE
  end

  subgraph VERCEL["Vercel functions (app/api). The only place keys are used"]
    GUARD["_guard.js: own pages only, limit per visitor"]
    HEAR["/api/hear"]
    ROUTE["/api/route"]
    WRITE["/api/write, ask, cook"]
    SPEAK["/api/speak, phrase, own"]
    READ["/api/read"]
    DOOR["/api/home, news, agent"]
    PURSE["_sarvam.js and _spend.js<br/>key, retries, spending cap"]
  end

  subgraph SARVAM["Sarvam"]
    STT["Dictate, Saaras"]
    TF["Token Factory<br/>Sarvam 105B, DeepSeek V4.1 Flash"]
    PRISM["Prism"]
    VOICE["Bulbul, Mayura, Voice Cloning,<br/>Content Studio"]
    DOC["Document AI"]
  end

  AI["Your AI assistant or a phone shortcut"]
  DB[("Upstash Redis<br/>shared homes, optional")]

  MIC -->|audio| HEAR
  CORE -->|words| ROUTE
  CORE -->|message| WRITE
  MIC -->|text to say| SPEAK
  UI -->|photo| READ
  STORE <-.->|sync| DOOR
  AI -.->|MCP or HTTP with a key| DOOR
  DOOR -.-> DB

  HEAR --> STT
  ROUTE --> TF
  ROUTE -->|fallback| PRISM
  WRITE --> TF
  SPEAK --> VOICE
  READ --> DOC
  READ --> TF
  DOOR -.->|writes up the news| TF
```

Dotted lines need a Redis database. The public link does not have one yet.

### One message, from voice to TV
```mermaid
sequenceDiagram
  actor R as Rahul
  participant B as Browser
  participant A as Vercel functions
  participant S as Sarvam
  R->>B: "The dog tore the sofa"
  B->>A: POST /api/hear (audio, family names)
  A->>S: Dictate (Saaras if it fails)
  S-->>B: words and language
  R->>B: who should hear it
  B->>A: POST /api/write (message)
  A->>S: 105B: what does it mean? unkind? about a famous person?
  A->>S: 105B: write headline and story
  A->>S: 105B: was anything added?
  S-->>B: story, or the plain meaning
  Note over B: core/ rules: not shown to the person it is about,<br/>big news waits for a yes, the sofa tears
  B->>A: POST /api/write (story, viewer's language)
  A->>S: 105B: translate, translate back, compare
  B->>A: POST /api/speak
  A->>S: Bulbul
  S-->>B: audio on the family TV
```

### Backend
| Endpoint | What it does | Sarvam used |
|---|---|---|
| `POST /api/hear` | Recording to words | Dictate, Saaras |
| `POST /api/route` | Words to one action in the app | DeepSeek V4.1 Flash and 105B on Token Factory, then Prism |
| `POST /api/write` | Message to news; news to the viewer's language | 105B |
| `POST /api/speak` | Text to voice | Bulbul |
| `POST /api/phrase` | One line in their language before you call | Mayura |
| `POST /api/own` | Your message in their language and your voice. `?as=dub` does the same for a video | 105B, Voice Cloning, Content Studio |
| `POST /api/read` | Photo of a letter or recipe to text and English | Document AI, 105B |
| `POST /api/ask` | A caller's follow-up question | 105B |
| `POST /api/cook` | A question while cooking | 105B |
| `GET /api/call` | Live call with a voice agent (not switched on) | Voice Agents |
| `POST /api/home` | One family on many phones | none |
| `POST /api/agent`, `/api/news` | News from an AI assistant (MCP) or a shortcut (HTTP, [spec](app/public/openapi.json)) | 105B |

### Design choices
- **Models write, code decides.** What goes on air is decided by tested functions in `core/`, never by a model.
- **Check, then check again.** 105B writes, code compares numbers and names, and a second 105B call looks for anything added. If it fails, your plain meaning is read.
- **The key stays on the server.** The browser only talks to `/api/*`.
- **A spending cap.** Every visitor to the public link spends the same credits, so `_spend.js` takes money from one shared purse before each call.
- **It still works when Sarvam is down.** The server retries, then recorded shows play and typed news goes out in your own words.
- **Who you are comes from a signed key**, never from what a request says (`api/_key.js`).

More detail, with each job in the newsroom and its fallback: [ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Sarvam products used
| Product | Model or endpoint | Without it | Code |
|---|---|---|---|
| Dictate | `/v2/dictate` | Ums stay in and family names are misspelt | `api/hear.js` |
| Saaras | `saaras:v4` | You cannot talk to the home | `api/hear.js` |
| Sarvam 105B | `sarvam-105b-conversations` | No news stories and no translation | `api/_write.js`, `src/core/telling.js` |
| Token Factory | `/v2/chat/completions` | No chat models. DeepSeek V4.1 Flash on it picks your command ([why](docs/MODEL_CHOICE.md)) | `api/_sarvam.js` |
| Prism | `sarvam-prism`, `/v2/systemone` | No third fallback for commands | `api/route.js` |
| Bulbul | `bulbul:v4-flash` | The TV is silent | `api/speak.js` |
| Mayura | `mayura:v1` | No line to open the call with | `api/phrase.js` |
| Instant Voice Cloning | `/voices/clone` | Your message is heard only in the language you spoke | `api/own.js` |
| Content Studio | `/dubbing/jobs` | Video hello only in the language you spoke | `api/_dub.js` |
| Document AI | `/doc-ai/v1` | Old letters stay as pictures | `api/read.js` |

Code for Voice Agents is in `api/call.js` but it is **not switched on** ([setup](docs/POO_AGENT.md)). All paths are under `app/`.

## Rules the product keeps
- Nobody sees news about themselves.
- Only what was sent. No invented reasons, places, numbers or names.
- Nobody's voice is copied without their yes, and each copy is labelled on screen.
- Engagements, weddings and babies need a yes first. Silence means no.
- The sample families are made up. Sample photos are marked and credited in `app/public/photos/CREDITS.txt`.

## Keys and privacy
- No API key or password is in this repository. Keys are server settings.
- Without a database, what you save stays on your own device.
- What you say, and any letter photo or video hello you send, goes to Sarvam to be read, translated or spoken.

## Testing
All run from `app/`.

| Command | What it checks |
|---|---|
| `npm test` | Rules and server functions, with Sarvam faked |
| `npm run e2e` | The main walk-through on phone and laptop, with screenshots and accessibility |
| `npm run verify` | User journeys in a real browser |
| `node scripts/check-live.mjs` | Real Sarvam calls on the live site (spends credits) |

## Project layout
```
app/
  api/        serverless functions; the only code that sees a key
  src/core/   house rules, plain tested functions, no React
  src/state/  the store, saved in the browser, and phone-to-phone sync
  src/voice/  recording, playing and calling the api
  src/iso/    the house, drawn on a canvas (art/ has the sprites)
  src/ui/     screens: door, TV, radio
  src/cards/  panels: tell, call, cook, memories
  src/data/   sample families and recorded lines
  test/       unit tests
  e2e/ verify/  browser tests
docs/         architecture, decisions, user flows, screenshots
```

## Limits
- No push notification when the app is closed.
- Sharing a home across phones, and news from an assistant, need a Redis database. The public link does not have one yet.
- The live voice agent call is not switched on.

## Languages
The opening show is recorded in English, Hindi, Tamil, Telugu, Bengali and Marathi. Your family's own news is told in Hindi, Telugu, Tamil, Malayalam, Kannada, Marathi, Gujarati, Punjabi, Bengali, Odia and English. Choose yours in Settings.
You can talk to the home in the 23 languages Saaras hears.

## Why it is built this way
- People feel closer after hearing a voice than after typing, and expect it to be more awkward than it is ([Kumar and Epley, 2021](https://doi.org/10.1037/xge0000962)). So the voice comes first, and every story ends in a call.
- Children who know more of their family's stories tend to do better ([Duke, Lazarus and Fivush, 2008](https://doi.org/10.1037/0033-3204.45.2.268)); the link is a correlation. So the home hands you a question to ask.
- A small message out of nowhere is welcomed more than the sender expects ([Liu and others, 2022](https://www.eurekalert.org/news-releases/958120)). So a laddoo, a chappal or a prank is one tap.

## More to read
- [Architecture](docs/ARCHITECTURE.md)
- [User flows](docs/USER_FLOWS.md)
- [Decisions](docs/DECISIONS.md)
- [Which model, and why](docs/MODEL_CHOICE.md)
