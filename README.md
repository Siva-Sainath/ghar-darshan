# Ghar Darshan

**The news from your own home.** Ammamma says one sentence in Telugu. Sarvam understands it, writes it as news, checks that
nothing was added, and tells each person in the family in their own language, with the word they call her. Then they hear her: if she says yes, in her own voice, speaking their language.

**[Open it](https://ghar-darshan.vercel.app)** and tap "Watch tonight's news". Works on a phone.

**[Watch the 35-second demo](docs/video/ghar-darshan-demo.mp4)**: the real app, live Sarvam calls, one sentence told to three people in three languages. (Ammamma's voice in it is made with Bulbul.)

Built for the Sarvam Year-End Hackathon, track "Call Family More", for people who miss home and can't talk every day.

## What happens
1. Someone at home talks, or shares a picture. Any Indian language.
2. A few seconds later a family broadcast is ready. Tara reads it on a full-screen TV, then plays the person's own voice.
3. One tap sends back love, a laddoo or a chappal. The sender is told, with a button to call.

Around it is a small shared house: a kitchen with jars and recipes, evening chai, a memory room where Ammamma's handwritten recipe can be read out in her own language, the dog's courtyard, and pranks.

Before you ring someone, their card gives you a question you have probably never asked them, and one line in their language to open with.

## What Sarvam does here
| Product | Its job |
|---|---|
| Dictate | Writes down what the person meant: no ums, "Nandini, no sorry, Anjali" becomes Anjali, and family names given to it as vocabulary |
| Instant Voice Cloning | Says the sender's own message in your language, in their own voice, only if they tick yes, only for that message |
| Mayura | Gives you one line to say in their language before you call, and the grand Hindi of the railway prank |
| Saaras | Hears what you ask the home to do, in any language, and backs up Dictate |
| Sarvam 105B | Takes over the deciding if the first model cannot. It writes the news, checks it, and puts the news into eleven languages, ten of them Indian |
| Document AI | Reads a photo of an old handwritten letter or recipe into the memory room |
| Bulbul | Reads it aloud, with a voice for each language |
| Sarvam Prism | Stands in if neither model can answer, turning what you said into one action |
| Token Factory | Serves both chat models (`/v2/chat/completions`). DeepSeek V4.1 Flash on it is the brain behind anything you say or type: it picks the action, the person and the room, and answers in your language ([how it was chosen](docs/MODEL_CHOICE.md)) |
| Voice Agents (not switched on yet) | Would make Poo's call to Dadi a live conversation once [set up](docs/POO_AGENT.md). Today that call runs on Saaras, 105B and Bulbul |

Without Sarvam the sample shows still play from recordings, but nobody's own news can be made. The [team of agents](docs/ARCHITECTURE.md#the-newsroom-a-small-team-of-agents) and what each does when it fails is in the architecture page.

## Languages
Tara tells the news in Hindi, Telugu, Tamil, Malayalam, Kannada, Marathi, Gujarati, Punjabi, Bengali, Odia and English. Choose yours in Settings.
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

To try the main thing: come in, tap **Tell family**. Talk, tap Stop, then **See it on TV**.

## Rules the product keeps
- Nobody sees news about themselves.
- Only what was sent. No invented reasons, places, numbers or names.
- Nobody's voice is copied without their yes. Each copy is checked against what they said, and labelled on screen.
- Engagements, weddings and babies need a yes first. Silence means no.
- The sample families are made up. Sample photos are marked on screen and credited in `app/public/photos/CREDITS.txt`.

## Not yet
There is no push when the app is closed. Two phones can share a home through door links and QR codes (`api/home.js`), but that needs a Redis database and a secret in the settings, and the public link has neither yet: there, everything is saved on one device.

## Why it is built this way
- People feel closer after hearing a voice than after typing, and expect it to be more awkward than it is ([Kumar and Epley, 2021](https://doi.org/10.1037/xge0000962)). So the voice comes first, and every story ends in a call.
- Children who know more of their family's stories tend to do better ([Duke, Lazarus and Fivush, 2008](https://doi.org/10.1037/0033-3204.45.2.268)); the link is a correlation. So the home hands you a question to ask.
- A small message out of nowhere is welcomed more than the sender expects ([Liu and others, 2022](https://www.eurekalert.org/news-releases/958120)). So a laddoo, a chappal or a prank is one tap.

## Read more
- [Architecture](docs/ARCHITECTURE.md)
- [User flows](docs/USER_FLOWS.md)
- [Decisions](docs/DECISIONS.md)
