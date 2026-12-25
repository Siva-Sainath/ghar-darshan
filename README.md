# Ghar Darshan

A shared family home for people who live apart. The family chats as usual; the living-room TV turns what matters into a
short, voice-led news show about your own family. Four made-up families come with it, and their stories without recordings
are read by the phone's own voice or shown as text. Built for the Sarvam Year-End Hackathon, track "Call Family More".

## Run it
    cd app
    npm install
    npm run dev        # http://localhost:5180
    npm test

The recorded voices are in the repo, so the show plays with no key and no network service.
To record or check lines, put `SARVAM_API_KEY=...` in `app/.env.local` (never committed).

## Rules the product keeps
- Nobody sees news about themselves.
- Only true things from what was sent. No invented reasons, places, numbers or names.
- Engagements, weddings and babies need a yes first. Silence means no.
- The family, their messages and their presence are made-up sample data. Sample photos are credited in `app/public/photos/CREDITS.txt`.

## Read more
- [Architecture](docs/ARCHITECTURE.md)
- [User flows](docs/USER_FLOWS.md)
- [Decisions](docs/DECISIONS.md)
