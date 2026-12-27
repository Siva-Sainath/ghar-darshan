# Which model decides what a command means

Measured on 27 December 2026 through the live site: 24 commands a judge might say to the home as Rahul (English,
Hindi, Telugu and Tamil), each with the action, person, room or change it must come back with. All through Sarvam's
Token Factory (`/v2/chat/completions`), with long thinking off (or as low as the model allows).

| Model | Right of 24 | Median | Slowest |
|---|---|---|---|
| `deepseekv4.1-flash-1017-interactive` | 24, and 24 again on a second run | 0.55 s, 0.54 s | 2.1 s |
| `deepseekv4.1-flash-1214` | 24 | 0.64 s | 1.8 s |
| `gemma4` | 24 | 0.76 s | 1.9 s |
| `qwen38-27b` | 23 | 0.57 s | 2.2 s |
| `glm5.3-flash` | 23 | 0.84 s | 2.0 s |
| `sarvam-105b-conversations` | 21 | 0.45 s | 1.9 s |
| `sarvam-105b` | 18 | 0.56 s | 1.8 s |

All seven answered Hindi, Telugu and Tamil in the speaker's language. `glm5.3` was left out for its price, and the two
Provisioned Throughput models need to be switched on for an account.

So DeepSeek V4.1 Flash (interactive) decides, and Sarvam 105B takes over if it cannot. 24 commands is a small set:
it shows which models keep up, not a ranking to the last point.
