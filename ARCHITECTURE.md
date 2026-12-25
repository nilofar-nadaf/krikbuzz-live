# Architecture

```mermaid
flowchart LR
  Web[React on Vercel] -->|REST| API[Express on Render]
  API -->|WebSocket: balls and chat| Web
  Sim[Ball simulator] --> DB[(MySQL / TiDB)]
  Sim --> Hub[WebSocket hub] --> Web
  API --> DB
  API --> Gemini[Gemini API]
```

The simulator and hub run inside the same Node process as the API.

## Data model
| Table | Key | Purpose |
|---|---|---|
| users | id, unique email | bcrypt password hash, role |
| matches | id | the demo match |
| balls | (match_id, seq) | every delivery and its commentary |
| predictions | (user_id, match_id, innings, over_no) | one per fan per over |
| chat_messages | id | chat history |

The score is calculated from stored balls. Innings numbers keep increasing so the match can loop.

## Reconnecting
The client sends its last `seq`. The hub queues new live balls, sends the missed ones from the database in order, then sends the queue. A `seq` check prevents duplicates.

## AI
- **Commentary:** Gemini writes several lines per event type once at startup. Each ball picks one. This never delays the feed and saves free quota. Lines containing digits are rejected.
- **Ask the match:** Gemini only classifies the question. Code calculates every number from the database. Other questions are refused.
- **Moderation:** a small word list, then Gemini. If Gemini is down, only the word list applies.

## Trade-offs and limits
- One server instance: clients and chat rate limits are held in memory.
- A second simulator on the same database causes skipped balls, so only one may run.
- Free Render sleeps when idle; an uptime monitor keeps it awake.
- The balls table grows forever.

## What breaks first at 100,000 fans
1. The single Node process: it sends each ball to every socket in a loop. Fix: several hub instances with Redis pub/sub and one separate simulator.
2. Database load when many fans reconnect at once. Fix: cache recent balls in memory or Redis.
3. Leaderboard polling every 5 s. Fix: push it over the WebSocket.
4. AI quota for chat and questions. Fix: queue and cache requests.
