# Decisions and why (25 Dec 2026)

| Decision | Why | What we gave up |
|---|---|---|
| A shared pixel-art home, one cut-open room at a time | Feels like a place to come back to, and reads clearly for older people | A plain feed would have been quicker to build |
| Five made-up families, or your own | A visitor finds one that feels like theirs | Recorded voices for one family only |
| No 3D, no avatar newsreader | A realistic presenter risked looking creepy; four voices carry character | A face on screen |
| Voice or one tap, never "play" | Grandparents should not have to steer a character | Game depth |
| Talking or sharing a picture is the input | One sentence is enough, and nobody has to write a report | Stories we could get by asking |
| Nobody sees news about themselves | Keeps it a way to learn about others, not a mirror | A personal highlight reel |
| Plain spoken English, rewritten from the message | The first scripts shuffled the sender's words and nobody understood them | Quoting word for word |
| Sample voices ship with the app; new lines are made live | The show must work when the service is slow or down | Some megabytes |
| Only Sarvam's voices, or captions | The phone's robot voice broke the feeling of home | Sound when the service is down |
| Many small model steps with a check after each | One big request looped and added things; separate checks caught planted mistakes in testing | A second or two |
| Relative words come from the family tree, not the model | Translation turned Dadi into grandfather | Families have to say who is who |
| Laddoo and chappal instead of a like | It is how families really answer | Needs a second look for people who don't know the joke |
| Ask "what's been hard lately?" instead of a settings menu | A list of disabilities feels like a form | Explicit control up front (still available later) |
| Original art and sample photos with credits | No copied game art, no real family | Photographic sample faces |
| Device-only storage for now | Honest demo, no accounts | Real sharing between phones |
| Our own chat and WhatsApp export, no bot | WhatsApp does not let an app read a personal group | Automatic import |
| Sarvam Prism picks the action, word matching only as a fallback | It understood 61 of 66 test sentences; word matching got 34 | A network call for each request |
| Notices only while the app is running, two a day | Push needs a server and stored subscriptions; a flood gets switched off | Nothing arrives when the app is closed |
| Cooking questions about allergy, illness or food safety are never sent to the model | A wrong answer can hurt someone | Some harmless questions get the same refusal |
| Jars and memories start empty for other families | Showing the Raichands' memories as theirs would be a lie | Less to see on a first visit |
| No button for anything not built | A button that opens an empty card breaks trust | The house offers less for now |
| A copied voice only with a tick, off by default, for one message | It is someone's voice; it must never say what they didn't | Fewer people will hear it |
| A second check before a copied voice speaks | In testing the model added "I'm making avakaya" to other people's messages | About half a second, and now and then it falls back to the original |
| Mayura's own English letters, not the transliterate endpoint | That one slipped Hindi words into Telugu and Odia | Nothing |
| "Watch tonight's news" on the front door | Five steps stood between a visitor and the point of it | They start in a sample family |
| Every prank ends with "Call" | Laughing together is the reason, the call is the goal | Nothing |
| The newspaper prints only what may leave the house, and asks who it is about before sending | A sheet on the fridge or in a group chat is read by people the reader did not choose | Quiet and big news is on the TV, never on the paper |
