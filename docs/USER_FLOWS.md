# User flows

Status: the house, voice bar and cards are in; TV, radio, silent TV and chat are being finished; newspaper, year show and
decorating are planned.

## First visit
```mermaid
flowchart TD
  A[The house, painted in] --> B[Come in]
  B --> C{Tara asks: is anything hard for you?}
  C -->|says what| D[Home adjusts: bigger words, slower, silent with text...]
  C -->|I'm fine| E[As it is]
  D --> F[Six stories came in while you were away]
  E --> F
  F -->|voice or one tap| G[Family TV]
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
| "Radio" / "quiet TV" | Listen only, or read with no sound |
| "Scold him" / "so proud" / "laugh at that" | The family reacts, in character |
| "Leave a gift for Dadi" | A wrapped gift waits, with your voice |
| "I'm making dal" | Who in the family can help, and who is free |
| "When can I call Dadi?" | Good hours across London and Delhi |
| "Show me our year" (planned) | A told wrap-up of the year |
