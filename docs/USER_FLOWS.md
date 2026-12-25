# User flows

Status: voice and typing, the five rooms, the TV, radio, silent TV, family chat and the call screens work. What the things in
the kitchen, chai, memory and pet rooms do, gifts and two-people-at-once are planned.

## First visit
```mermaid
flowchart TD
  A[Your living room] --> B[Come in]
  B --> C{Tara asks: is anything hard for you?}
  C -->|says what| D[Home adjusts: bigger words, slower, silent with text...]
  C -->|I'm fine| E[As it is]
  D --> F[Six stories came in while you were away]
  E --> F
  F -->|voice or one tap| G[The view goes into the TV]
  G --> H[React, send something back, or call]
```

## The daily loop
```mermaid
flowchart LR
  Chat[Chat as usual] --> Pick[A few lines become news] --> Watch[Watch, listen or read] --> Reply[React or gift] --> Call[Call at a good time]
  Reply --> Chat
```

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
| "I'm making dal" (kitchen planned) | Says so, and who to call about it |
| "Leave a gift for Dadi" (planned) | Says so, and offers the family chat |
| "Order a pizza" | Says it can't, and what it can do |
