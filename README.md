# Krikbuzz Live

A real-time cricket match centre with AI. A simulator plays an endless demo match.

- Live app: https://krikbuzz-live-liard.vercel.app
- API: https://krikbuzz-live-x0lu.onrender.com

## Tech
React (Vite), Node.js, Express, `ws`, MySQL (TiDB Cloud online), Gemini API.

## Setup
1. Run `Backend/server/schema.sql` in MySQL.
2. Copy `Backend/server/.env.example` to `.env` and fill it in. For TiDB also set `DB_SSL=true`.
3. Backend: `cd Backend/server && npm install && node index.js`
4. Frontend: `cd Frontend/client && npm install && npm run dev`

The frontend uses `VITE_API_URL` (default `http://localhost:4000`).

## Test logins
| Role | Email | Password |
|---|---|---|
| Fan | fan@krikbuzz.test | FanDemo#2026 |
| Admin | admin@krikbuzz.test | AdminDemo#2026 |

## Tests (in `Backend/server`)
- Unit: `node --test unit.test.js`
- API contract (server running): `node test.js`
- 50 fans over WebSocket: `node loadtest.js <api url>`

## Feature status
| Feature | Status |
|---|---|
| Signup, login, fan and admin roles | Done |
| Sequenced balls, scorecard, replay | Done |
| WebSocket live feed | Done |
| Predictions and leaderboard | Done (leaderboard refreshes every 5 s) |
| Chat, rate limit, moderation | Done (no chat history on page load) |
| AI commentary and Ask the match | Done |
| Redis scaling, innings summary, bonus | Not done |

## AI usage log
| Where | How AI was used |
|---|---|
| Planning, code, tests, documents | Claude wrote most of the code and drafts |
| Setup and deployment | Claude guided; I ran the commands and configured the services |
| Debugging | I shared errors; Claude explained the causes and fixes |
| Inside the app | Gemini writes commentary lines, classifies questions and moderates chat |
