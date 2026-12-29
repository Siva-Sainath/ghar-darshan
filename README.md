# Ghar Darshan

**Say what happened at home. The house shows it, the family hears it, and somebody calls.**

Ghar Darshan is a web app for people who live away from their family. It turns small news from home into the family's own TV show.

- **Try it:** https://ghar-darshan.vercel.app (no login or test account needed, works on a phone). Tap "Watch tonight's news".
- **Watch it:** [35-second demo](docs/video/ghar-darshan-demo.mp4). Real app, live Sarvam calls.
- **Built for:** the Sarvam Year-End Hackathon, track "Call Family More", by Siva Bandi.

## Screenshots
| The house | News changes the house | The family TV | Video hello | Family radio |
|---|---|---|---|---|
| <img src="docs/screenshots/house.jpg" width="180" alt="A pixel-art family house with a Tap to talk button"> | <img src="docs/screenshots/sofa-torn.jpg" width="180" alt="The sofa is torn after the news that the dog tore it"> | <img src="docs/screenshots/family-tv.jpg" width="180" alt="The news on the family TV with a call button"> | <img src="docs/screenshots/video-hello.jpg" width="180" alt="Recording a video hello for one person"> | <img src="docs/screenshots/family-radio.jpg" width="180" alt="A big-button radio for anyone in the family"> |

## The problem
Calls from far away get short. You say "all good" and hang up. The small things, like what broke or who is visiting, never get told, and those are what make people want to talk.

## What it does
1. You tap and say what happened, for example "the dog tore the sofa". You can also type or send a picture.
2. You choose who hears it.
3. The sofa in the little house gets torn. Tara, the newsreader, tells the news on the family TV in each person's language.
4. The family sends back love, a laddoo or a chappal, or answers in their own voice. Every answer ends in a call button.

Anyone who wants it simpler can use the **family radio**: one screen with very big buttons that reads the news aloud and takes your voice.

You can also move around by voice ("go to the kitchen", "call Dadi"). The house holds recipes, evening chai, old stories, a memory room, a guessing game and pranks.

## Run it
You need [Node](https://nodejs.org) 22 or newer.

    git clone https://github.com/Siva-Sainath/ghar-darshan
    cd ghar-darshan/app
    npm install
    npm run dev        # open http://localhost:5180
    npm test           # no key needed

The sample families work without a key. For live news:

1. [Make a Sarvam key](https://indus.sarvam.ai/key-management).
2. Copy `app/.env.example` to `app/.env.local` and put your key in it. Git ignores this file.
3. Start `npm run dev` again.

Then tap **Tell family**, talk, tap **Stop**, choose who hears it, and tap **See it on TV**.

## Sarvam products used
| Product | What it does here | Code |
|---|---|---|
| Dictate | Writes down what you meant, without the ums, and spells family names right | `app/api/hear.js` |
| Saaras (`saaras:v4`) | Hears what you ask the home to do, and backs up Dictate | `app/api/hear.js` |
| Sarvam 105B | Understands the news, writes it, checks that nothing was added, and translates it | `app/api/write.js` |
| Token Factory | Serves the chat models. DeepSeek V4.1 Flash on it picks the action from what you said ([why](docs/MODEL_CHOICE.md)) | `app/api/_sarvam.js`, `app/api/route.js` |
| Sarvam Prism | Picks the action if neither chat model can | `app/api/route.js` |
| Bulbul (`bulbul:v4-flash`) | Reads the news aloud, with a voice for each language | `app/api/speak.js` |
| Mayura (`mayura:v1`) | Gives you one line to say in their language before you call | `app/api/phrase.js` |
| Instant Voice Cloning | Says your message in the listener's language, in your voice, only if you tick yes | `app/api/own.js` |
| Content Studio | Video hello: your 20-second video, in their language and your voice, if you choose | `app/api/_dub.js` |
| Document AI | Reads a photo of an old handwritten letter or recipe | `app/api/read.js` |

The code for Sarvam Voice Agents is there too (`app/api/call.js`), but it is **not switched on**. The call from Poo to Dadi runs on Saaras, 105B and Bulbul. [Setup notes](docs/POO_AGENT.md).

## System architecture
There are three parts. The app runs in your browser. A few small server functions on Vercel hold the key. Sarvam does the hearing, writing and speaking.

```mermaid
flowchart LR
  You([You talk, type<br/>or send a picture]) --> App[The app in your browser<br/>React, house drawn on a canvas]
  App <--> Api[Server functions<br/>app/api<br/>the only place the key is used]
  Api <--> S[Sarvam<br/>hear, write, translate, speak]
  App --> Rules[House rules<br/>app/src/core<br/>plain tested code]
  Rules --> TV([Family TV, the house<br/>and a call button])
```

### How "the dog tore the sofa" becomes news
```mermaid
flowchart TD
  A([You speak]) --> B[1. Hear<br/>Dictate, or Saaras if it fails]
  B --> C[2. Understand<br/>Sarvam 105B]
  C --> D{3. House rules<br/>our own code}
  D -->|not for air| X([Stays off the TV])
  D -->|fine| E[4. Write the story<br/>Sarvam 105B]
  E --> F[5. Check nothing was added<br/>Sarvam 105B]
  F --> G[6. Translate for each viewer<br/>Sarvam 105B]
  G --> H[7. Read it aloud<br/>Bulbul]
  H --> I([On the family TV.<br/>The sofa is torn.])
```

The important idea: **models hear, write and speak, but ordinary code decides what goes on air.** Code checks that you never see news about yourself, that big news has a yes, and that names and numbers did not change. If the check finds something added, the app uses your plain meaning instead. If a translation changes the meaning, that person hears it in English.

### How a voice command works
```mermaid
flowchart LR
  A([&quot;go to the kitchen&quot;]) --> B[Saaras<br/>speech to words]
  B --> C[DeepSeek V4.1 Flash<br/>on Token Factory]
  C -->|cannot| D[Sarvam 105B]
  D -->|cannot| E[Sarvam Prism]
  C --> F([The home does it])
  D --> F
  E --> F
```

### When something fails
- Sarvam is busy: the server tries again.
- Sarvam is down or the credits are used up: recorded shows still play, and typed news still goes out in your own words.
- Spending is capped, so a public link cannot drain the key (`app/api/_spend.js`).

The full design, with every agent and its fallback, is in [ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Keys and privacy
- No API key or password is in this repository. The key is read from a setting on the server (`SARVAM_API_KEY`) and never sent to the browser.
- Without a database, what you save stays on your own device.
- What you say, and any letter photo or video hello you send, goes to Sarvam to be read, translated or spoken.

## Languages
The opening show is recorded in English, Hindi, Tamil, Telugu, Bengali and Marathi. Your family's own news is told in Hindi, Telugu, Tamil, Malayalam, Kannada, Marathi, Gujarati, Punjabi, Bengali, Odia and English. Choose yours in Settings.
You can talk to the home in the 23 languages Saaras hears.

## Rules the product keeps
- Nobody sees news about themselves.
- Only what was sent. No invented reasons, places, numbers or names.
- Nobody's voice is copied without their yes. Each copy is checked against what they said, and labelled on screen.
- Engagements, weddings and babies need a yes first. Silence means no.
- The sample families are made up. Sample photos are marked on screen and credited in `app/public/photos/CREDITS.txt`.

## Not yet
There is no push when the app is closed. Two phones can share a home through door links and QR codes (`api/home.js`), and an AI assistant can send it news (`api/agent.js`), but both need a Redis database and a secret in the settings, and the public link has neither yet: there, everything is saved on one device.

## Why it is built this way
- People feel closer after hearing a voice than after typing, and expect it to be more awkward than it is ([Kumar and Epley, 2021](https://doi.org/10.1037/xge0000962)). So the voice comes first, and every story ends in a call.
- Children who know more of their family's stories tend to do better ([Duke, Lazarus and Fivush, 2008](https://doi.org/10.1037/0033-3204.45.2.268)); the link is a correlation. So the home hands you a question to ask.
- A small message out of nowhere is welcomed more than the sender expects ([Liu and others, 2022](https://www.eurekalert.org/news-releases/958120)). So a laddoo, a chappal or a prank is one tap.

## More to read
- [Architecture](docs/ARCHITECTURE.md)
- [User flows](docs/USER_FLOWS.md)
- [Decisions](docs/DECISIONS.md)
- [Which model, and why](docs/MODEL_CHOICE.md)
