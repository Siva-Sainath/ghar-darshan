# Architecture

React 19 and Vite, no 3D, no game engine. Rules are plain tested functions; screens only read the store and ask.

```mermaid
flowchart LR
  subgraph In[What the family does]
    M[Mic] --> H[api/hear<br/>Saaras] --> Q[api/route<br/>DeepSeek V4.1 Flash,<br/>then 105B, then Prism]
    T2[Typed words] --> Q
    Q --> R[core/decide.js<br/>action to screen<br/>core/intent.js when offline]
    C[Family chat line] --> N[core/newsroom.js<br/>chat or news]
  end
  subgraph Core[Rules, pure and tested]
    N --> S[safety · factcheck · plain]
    N --> F[feed.js<br/>not about you]
    F --> B[bulletin.js<br/>consent, taste, order]
  end
  B --> D[director.js<br/>one owner of what is on air]
  D --> A[voice/<br/>Bulbul, her own recording, or captions]
  R --> ST[state/store.js<br/>saved on this device]
  ST --> UI[cards/ and ui/<br/>TV, radio, silent TV, chat]
  ST --> W[iso/home.js<br/>one cut-open room on a canvas]
  W --> Art[art/<br/>sprites drawn in code]
  W --> Sp[ui/Home.jsx<br/>a real button over each thing]
  D --> UI
```

## Folders in `app/src`
| Folder | What it owns |
|---|---|
| `core/` | Product rules. No React, no browser, no drawing. Run with `node --test` |
| `data/` | Five made-up families, their stories, reactions, room contents and welcome lines |
| `state/` | One store, saved in `localStorage` |
| `voice/` | One call to say a line; small original sounds made with Web Audio |
| `iso/` | The five rooms in four home styles: drawing, what is where, the slide between rooms, the zoom into the TV |
| `art/` | Palette and sprite drawing. All art is original and drawn in code |
| `cards/`, `ui/` | The panels and the frame around the house |

## One family at a time
`core/families.js` gives every family the same shape: people, family words, relations, stories, clocks, who is in which room.
The Raichands come from `data/raichand.json` with recordings; the other four and a typed-in family are built from their names
and roles. A relation is only stated when the roles make it certain. Saved things are kept apart for each family.

The canvas has no click handling. It reports where things are (`onSpots`) and `ui/Home.jsx` lays buttons over them, at least
48px each way, so touch, keyboard and screen readers all work.

## From words to the screen
`core/decide.js` takes the words and the model's `{action, sure}` and returns what to do. It draws nothing, so any view can call it.
- `sure` 0.7 or more: do it. 0.4 to 0.7: ask "Did you mean ...?" with one button. Below that, or `cannot`: say what the home can do.
- Names and dishes are picked from the words themselves.
- A request for something not built says so and offers something that is.
- If the server can't be reached, `core/intent.js` matches the words on the device.
- The mic records until a pause or a second tap, 15 seconds at most. If hearing fails, you are told and can type.

## The newsroom: a small team of agents
One spoken sentence becomes news that each person hears in their own language. Every member has one job, takes one plain
object and gives one back. Models read, write and speak. **What may go on air is decided by ordinary tested code, never by a model.**
The team is written down in `core/team.js`, and the app shows its steps under "How this became news".

```mermaid
flowchart LR
  V[Ammamma talks<br/>in Telugu] --> L[Listener<br/>Dictate]
  L --> R[Reader<br/>Sarvam 105B<br/>what does it mean?]
  R --> E1{Editor<br/>house rules<br/>unkind? famous? about whom?}
  E1 -->|not for air| Stay[Stays in the family]
  E1 --> W[Writer<br/>Sarvam 105B]
  W --> C[Checker<br/>Sarvam 105B<br/>anything added?]
  C -->|added something| Plain[Use the plain meaning]
  C --> E2{Editor<br/>big news needs a yes<br/>hidden from its people}
  Plain --> E2
  E2 --> I[Interpreter<br/>Sarvam 105B<br/>once per viewer]
  I -->|translated back,<br/>meaning changed| En[Tell it in English]
  I --> P[Presenter<br/>Bulbul]
  En --> P
  P --> TV[The family TV,<br/>then her own voice]
```

| Who | Runs on | Takes | Gives | When it fails |
|---|---|---|---|---|
| Listener | Dictate `/v2/dictate`, with the family's names as vocabulary | a recording, any Indian language | what the person meant to say, the language | Saaras `saaras:v4` writes down every word; if that fails too, the voice stays off TV and the sender is told |
| Voice | 105B, a second 105B check, then voice cloning `/voices/clone` | the sender's recording and words, with their yes | the same message in your language, in their voice | you hear the original recording |
| Phrasebook | Mayura `mayura:v1` | one English line | that line in their language, in its own letters and in English letters | you are told, and can still call |
| Reader | Sarvam 105B | the words, the family's names | `means`, `news`, unkind, private, famous | it waits and is read again a minute later |
| Writer | Sarvam 105B | the meaning | headline, two or three sentences, a reason to call | the plain meaning is read out |
| Checker | Sarvam 105B | the news and the message | same, or what was added | the plain meaning is read out |
| Interpreter | Sarvam 105B | the finished news, the viewer's language and word for each relative | the news in that language, translated back and compared | that person hears it in English |
| Presenter | Bulbul `bulbul:v4-flash` | a line and its language | a voice | the words stay on screen as captions |
| Archivist | Document AI, then 105B | a photo of a letter or recipe | its words, its language, what it means in English | the photo is kept and you can write a line yourself |
| Doorkeeper | DeepSeek V4.1 Flash on Token Factory, then 105B, then Sarvam Prism | what you said to the home | one action and how sure it is | word matching on the device |
| Editor | code in `core/` | the story, the family tree, who is watching | on air or not | off air |

Why so many small steps: asking for everything at once made the model loop, and a separate check caught additions the
writer could not see in its own work. Numbers and names are also compared by code, so a wrong count never airs.

One sentence, three people: the grandson hears "Ammamma", her daughter hears "అమ్మ", the granddaughter who watches in Hindi hears "नानी".
The words come from the family tree (`core/kin.js`, `core/homewords.js`), not from the model.

## Answers from the family
While a story plays, one tap throws love, a laddoo or a chappal at the screen (`ui/Cheers.jsx`). Quiet and big news only offers
love, a hug and pride. The person whose news it was is told once who answered, with a button to call them.

## Voices
- Sample lines are recorded ahead with Bulbul; the cast is in `voice/cast.json`. New lines are made live through `api/speak`.
- `scripts/record.mjs` records only changed lines. `scripts/listen-back.mjs` sends each recording to Saaras and compares it with the script.
- Every voice is Sarvam's or a family member's own recording. If a line can't be made, the captions stay up. The phone's robot voice is never used.

## Server
`app/api/` holds twelve small functions: `home` (a shared family log used by `state/sync.js` for door links across phones), `agent` (the way in for somebody's own assistant; 105B writes up what it sends), `call` (Voice Agents), `ask` (105B), `hear` (Dictate, Saaras), `own` (105B, voice cloning), `phrase` (Mayura), `route` (DeepSeek V4.1 Flash on Token Factory, then 105B, then Prism), `write` and `cook` (105B), `speak` (Bulbul), `read` (Document AI, then 105B). They reach Sarvam
through `api/_sarvam.js`, the only place the key is used; it retries when Sarvam is busy and has a limit per running server.
Allergy, illness and food safety questions are refused by `core/cooking.js` before any call. The Vite dev server runs these functions locally.
`scripts/tell-check.mjs` sends sample messages through the whole team, with planted mistakes the checks must catch.

## Notices
`core/notify.js` decides what may be said (pure, tested); `state/notifying.js` shows it through `public/sw.js`.
There is no push server: nothing arrives once the app is fully closed.

## Not built yet
Push when the app is closed, and real device and tracker connections. The public link has no Redis yet, so there the screens still save everything on one device.

## The credit limit online
Everyone who opens the public link spends the same Sarvam credits. `api/_spend.js` keeps what was spent in Redis where there is one, else in one private Vercel Blob file.
A server takes ₹1 at a time before it spends, and the total is only written if nobody else changed it first, so the limit holds across servers.
There is a total, a limit for each day, and a part that opens only when judging starts. When it is used up, or it can't be reached, no call is made:
the recorded shows still play. `test/spend.test.js` races three servers against each other.
