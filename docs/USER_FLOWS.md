# User flows

Status: voice and typing, the five rooms, the TV, radio, silent TV, family chat and the call screens work. What the things in
the kitchen, chai, memory and pet rooms do, gifts and two-people-at-once are planned.

## First visit
Four steps, each with an answer already chosen. Tapping through takes about eight seconds.
```mermaid
flowchart TD
  A[Come in] --> B[Who are you in this family?<br/>speak, type or tap: family and person<br/>or make your own]
  B --> C[Which home feels like yours?]
  C --> D[Here's you: keep or change the colour]
  D --> E{What's been hard lately? private}
  E -->|eating together| K[Kitchen]
  E -->|worry| Ch[Evening chai]
  E -->|time zones| T[Living room, who is free]
  E -->|see or hear| S[Living room, bigger and slower]
  E -->|alone, or nothing| L[Living room, the news]
```
Every step can be skipped. A returning person goes straight in.

Settings changes any of it later: who you are, home style, family, sound, comfort, each kind of notice, what's hard
lately, and start again.

One tap on "Watch tonight's news" skips all of this and opens the TV in the sample family.

## Before you call
Person card → a question to ask (another one, or leave it for them to answer out loud) → one line in their language, to read or hear slowly → Call.
Someone who was left a question sees it under "Left for you", taps "Answer out loud", and the answer becomes news.

## Your voice, their language
Tell family → tick "Say it in my voice" → talk → hear yourself in any language first. On TV, someone who watches in another language hears that version, with a label.
Without the tick, or if the check fails, they hear the real recording.

## Notices
Nothing is asked on first load. The phone's permission box appears only when you turn a kind on in Settings, or tap
yes after the first news ends. A notice comes while the app is open in the background, at most two a day, never in
quiet hours, and never with the words of a private note.

## The daily loop
```mermaid
flowchart LR
  Say[Say one thing, or share a picture] --> Made[Tara reads it, writes it, checks it] --> Ready[A new family broadcast is ready]
  Ready --> Watch[Full-screen TV: the news, then their own voice] --> Throw[One tap: love, laddoo, chappal] --> Told[The sender hears who answered] --> Call[Call]
  Told --> Say
```
After saying something, "How this became news" shows each step and which Sarvam product did it.

## Tell and miss
```mermaid
flowchart LR
  T[Tell them something<br/>20 things] --> P{Private?}
  P -->|hard day, sorry, unwell, miss you| One[To one person<br/>never the TV<br/>words never sent to the router]
  P -->|for everyone| Chat[Family chat, can be on the TV]
  M[What do you miss?<br/>14 things] --> Room[Goes to that room and does it:<br/>send, TV, lamp, Sunday time]
  One --> Why[Why this helps, with its source]
  Chat --> Why
  Room --> Why
```
The lists are our own. The reasons are links seen in studies, mostly of couples; none is proof that an app like this works.

## In each room
| Room | Tap | What happens |
|---|---|---|
| Kitchen | A jar | Lift the lid if it was left for you or for everyone; leave a recipe |
| Kitchen | Stove | One big step at a time, timer, ask a question |
| Kitchen | Plate | Send "eat with me tonight" |
| Chai balcony | Chair, cups, voice note | Who is there and their time, two cups, "I'm sitting here", thank you, a voice note |
| Memories | A year | How the day is told, one hidden thing, add your line, ask someone who was there |
| Memories | A new door, with a photo of a letter or recipe | Sarvam reads it; you see its words, hear them read, and get the meaning in English |
| Memories | Paper | One question for an elder |
| Courtyard | Moti, bowl, ball | Feed, throw, leave a treat, add his photo; the last walk is marked sample |

A family other than the Raichands starts with empty jars and memory doors waiting for their first memory.

## What people can say
| Say | What happens |
|---|---|
| "What did I miss?" | The TV tells tonight's stories |
| "Any news of Rohan?" | His story, or an offer to call him |
| "Radio" / "quiet TV" | Listen only, or read with no sound |
| "Scold him" / "so proud" / "laugh at that" | Your reaction, while a story is on |
| "When can I call Dadi?" / "who is free" | Good hours across the family's cities |
| "Tell everyone I got the job" | Written in the family chat, waiting for Send |
| "My eyes are weak" / "it's too fast" | The home adjusts |
| "I'm making dal" | The kitchen, with the steps, and who to call about it |
| "next" / "back" / "again" while cooking | Moves through the steps |
| "Leave a gift for Dadi" (planned) | Says so, and offers the family chat |
| "Today was hard" / "I'm sorry" | A note to one person, never the TV |
| "I miss evening chai" | The balcony, with two cups to send |
| "Order a pizza" | Says it can't, and what it can do |
