# Ghar Darshan

**The news from your own home.** Ammamma says one sentence in Telugu. Sarvam understands it, writes it as news, checks that
nothing was added, and tells each person in the family in their own language, with the word they call her. Then they hear her own voice.

Built for the Sarvam Year-End Hackathon, track "Call Family More", for people who miss home and can't talk every day.

## What happens
1. Someone at home talks, or shares a picture. Any Indian language.
2. A few seconds later a family broadcast is ready. Tara reads it on a full-screen TV, then plays the person's own voice.
3. One tap sends back love, a laddoo or a chappal. The sender is told, with a button to call.

Around it is a small shared house: a kitchen with jars and recipes, evening chai, a memory room, the dog's courtyard, and pranks.

## What Sarvam does here
| Product | Its job |
|---|---|
| Saaras | Hears what was said, in the language it was said in |
| Sarvam 105B | Understands, writes, checks, and puts the news into ten languages |
| Bulbul | Reads it aloud, with a voice for each language |
| Sarvam Prism | Turns "what did I miss?" or "I miss evening chai" into one action |

Without Sarvam the sample shows still play from recordings, but nobody's own news can be made. The [team of agents](docs/ARCHITECTURE.md#the-newsroom-a-small-team-of-agents) and what each does when it fails is in the architecture page.

## Run it
    cd app
    npm install
    npm run dev        # http://localhost:5180
    npm test

For live news, put `SARVAM_API_KEY=...` in `app/.env.local` (never committed). Without it the sample families still work.

## Rules the product keeps
- Nobody sees news about themselves.
- Only what was sent. No invented reasons, places, numbers or names.
- Engagements, weddings and babies need a yes first. Silence means no.
- The sample families are made up. Sample photos are marked on screen and credited in `app/public/photos/CREDITS.txt`.

## Not yet
Everything is saved on one device. Two phones don't share a home yet, and there is no push when the app is closed.

## Read more
- [Architecture](docs/ARCHITECTURE.md)
- [User flows](docs/USER_FLOWS.md)
- [Decisions](docs/DECISIONS.md)
