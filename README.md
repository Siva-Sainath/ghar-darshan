# Ghar Darshan

**Say what happened at home. The house shows it, the family hears it, and somebody calls.**

Tell it "the dog tore the sofa", in your own language. Sarvam understands it, writes it as news and checks that nothing was added. The sofa in the little house is torn too, Tara tells it on the family TV, and everyone who hears it gets a button to call you.

**[Open it](https://ghar-darshan.vercel.app)** and tap "Watch tonight's news". You are Rahul Raichand, far from home, and tonight's show asks what happened in your day. Works on a phone.

**[Watch the 35-second demo](docs/video/ghar-darshan-demo.mp4)**: the real app, live Sarvam calls, one sentence told to three people in three languages. (Ammamma's voice in it is made with Bulbul.)

Built for the Sarvam Year-End Hackathon, track "Call Family More", for people who miss home and can't talk every day.

## What happens
1. Tap to talk, and say what happened or send a picture. In a shared home, news can also come from your own AI assistant, through [one address](docs/ARCHITECTURE.md) it can post to.
2. You choose who hears it. A few seconds later it is on the family TV, told by Tara in each person's language, and the house changes with it: a torn sofa, a broken cup, a power cut, a new plant, guests at the door.
3. They send back love, a laddoo or a chappal, or answer in their own voice. Every answer ends in a call button.

You move around the house by voice too: "go to the kitchen", "play a prank on Poo", "call Dadi". Around the TV are the things a family shares: recipes, evening chai, a memories room with the album read aloud, Dadi's almirah and its stories, a guessing game in the family's own voices, and pranks that end by themselves.

Before you ring someone, their card gives you a question you have probably never asked them, and one line in their language to open with.

## What Sarvam does here
| Product | Its job |
|---|---|
| Dictate | Writes down what the person meant: no ums, "Nandini, no sorry, Anjali" becomes Anjali, and family names given to it as vocabulary |
| Instant Voice Cloning | Says the sender's own message in your language, in their own voice, only if they tick yes, only for that message |
| Mayura | Gives you one line to say in their language before you call, and the grand Hindi of the railway prank |
| Saaras | Hears what you ask the home to do, in any language, and backs up Dictate |
| Sarvam 105B | Takes over the deciding if the first model cannot. It writes the news, checks it, and puts the news into eleven languages, ten of them Indian |
| Sarvam Content Studio | Video hello: you talk to the camera for up to 20 seconds and Dadi sees it just as you said it. If she doesn’t know your language, Sarvam can put it in hers, still in your voice |
| Document AI | Reads a photo of an old handwritten letter or recipe into the memory room |
| Bulbul | Reads it aloud, with a voice for each language |
| Sarvam Prism | Stands in if neither model can answer, turning what you said into one action |
| Token Factory | Serves both chat models (`/v2/chat/completions`). DeepSeek V4.1 Flash on it is the brain behind anything you say or type: it picks the action, the person and the room, and answers in your language ([how it was chosen](docs/MODEL_CHOICE.md)) |
| Voice Agents (not switched on yet) | Would make Poo's call to Dadi a live conversation once [set up](docs/POO_AGENT.md). Today that call runs on Saaras, 105B and Bulbul |

If Sarvam can't be reached, the sample shows still play from recordings, and typed news still goes out in the sender's own words, checked on the phone, in the language it was typed in. The [team of agents](docs/ARCHITECTURE.md#the-newsroom-a-small-team-of-agents) and what each does when it fails is in the architecture page.

## Languages
The opening show is recorded in English, Hindi, Tamil, Telugu, Bengali and Marathi. Your family's own news is told in Hindi, Telugu, Tamil, Malayalam, Kannada, Marathi, Gujarati, Punjabi, Bengali, Odia and English. Choose yours in Settings.
You can talk to the home in the 23 languages Saaras hears.

## Run it
You need Node 22 or newer.

    git clone https://github.com/Siva-Sainath/ghar-darshan
    cd ghar-darshan/app
    npm install
    npm run dev        # http://localhost:5180
    npm test

For live news, [make a Sarvam key](https://indus.sarvam.ai/key-management), put `SARVAM_API_KEY=...` in `app/.env.local` (never committed), and start again.
Without it the sample families still work.

To try the main thing: come in, tap **Tell family**. Talk, tap Stop, choose who hears it, then **See it on TV**.

## Rules the product keeps
- Nobody sees news about themselves.
- Only what was sent. No invented reasons, places, numbers or names.
- Nobody's voice is copied without their yes. Each copy is checked against what they said, and labelled on screen.
- Engagements, weddings and babies need a yes first. Silence means no.
- The sample families are made up. Sample photos are marked on screen and credited in `app/public/photos/CREDITS.txt`.

## How it looks
Voice first, typing beside it. Tara takes you wherever you say, so the screen keeps few buttons:
- **One gold button** per screen: the thing to do next. On the house that is **Tap to talk**.
- **Cream buttons** answer or confirm: Send, Call, Yes, No.
- **Quiet words** for everything you could also just say: other rooms, More, Tell family.
- Every button is at least 48 pixels tall, flat, with plain words of one to three. Nothing bounces.

## Not yet
There is no push when the app is closed. Two phones can share a home through door links and QR codes (`api/home.js`), and an AI assistant can send it news (`api/agent.js`), but both need a Redis database and a secret in the settings, and the public link has neither yet: there, everything is saved on one device.

## Why it is built this way
- People feel closer after hearing a voice than after typing, and expect it to be more awkward than it is ([Kumar and Epley, 2021](https://doi.org/10.1037/xge0000962)). So the voice comes first, and every story ends in a call.
- Children who know more of their family's stories tend to do better ([Duke, Lazarus and Fivush, 2008](https://doi.org/10.1037/0033-3204.45.2.268)); the link is a correlation. So the home hands you a question to ask.
- A small message out of nowhere is welcomed more than the sender expects ([Liu and others, 2022](https://www.eurekalert.org/news-releases/958120)). So a laddoo, a chappal or a prank is one tap.

## Read more
- [Architecture](docs/ARCHITECTURE.md)
- [User flows](docs/USER_FLOWS.md)
- [Decisions](docs/DECISIONS.md)
