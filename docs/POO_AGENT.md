# Setting up Poo's live call (Sarvam Voice Agents)

Without this, "Let Poo make a call" still works: it listens, asks a follow-up and speaks with Saaras, Sarvam 105B and Bulbul.
With it, the call is a live two-way conversation. It has not been tried with a real agent yet.

## 1. Make the agent
In the Sarvam dashboard (indus.sarvam.ai), open Voice Agents and create an agent named **Poo**.

- First line: `Dadi! It's Poo, ringing from London, AI voice and full drama. So, what happened at home today?`
- Languages: Hindi and English. Pick a light, young woman's voice.
- Max call length: **2 minutes** (Sarvam charges ₹3.50 a minute).
- Instructions:

```
You are Poo, one of the Raichands, a made-up film family, ringing your grandmother (Dadi) from London. Speak as Poo, in the
first person. You speak with an AI voice: if asked, say plainly that this is an AI playing Poo, not a real person. Speak in the language she speaks, in short, warm, slightly dramatic lines.
Ask what happened at home today, then at most two short follow-up questions about what she said. Never ask about health,
medicine, money or a quarrel, and never give advice. If she says she is busy or has nothing to tell, say goodbye kindly.
Before ending, tell her she can choose on the screen who hears this.
```

Commit a version of the agent.

## 2. Add these to Vercel (Settings, Environment Variables), then redeploy
| Name | Value |
|---|---|
| `SARVAM_VOICE_KEY` | the Voice Agents API key (Settings, API Key, in Voice Agents) |
| `SARVAM_ORG_ID` | your organisation id |
| `SARVAM_WORKSPACE_ID` | your workspace id |
| `SARVAM_APP_ID` | the agent's id |
| `SARVAM_CALL_MINUTES` | `2`, the max call length you set above. Without it the live call stays off |
| `SARVAM_APP_VERSION` | the committed version number (optional) |

Never put the key in the code or in a chat.

## What protects the credits
Each call takes ₹7 from the same purse as every other Sarvam call, and one visitor can start four calls an hour.
Only the dashboard's max call length truly ends a call, so set it before adding the settings. The page also hangs up
at that time, but a page can be tampered with.
