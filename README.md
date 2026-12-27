# Krikbuzz Live

A real-time, simulated cricket match centre. Follow a looping India–Australia T20 demo, read live commentary, predict the next over, compete on the leaderboard, chat and ask grounded match questions. The Innings Explorer lets fans inspect historical scores at individual deliveries without interrupting the live feed.

## Deployment

- Frontend: https://mdk-krikbuzz-live.netlify.app/
- Backend and same-origin frontend alternative: https://krikbuzz-live-backend-6rva.onrender.com/
- Repository: https://github.com/Madhusudan04337/krikbuzz-live

Netlify serves the frontend, Render hosts the Docker-packaged Node.js server, and Neon hosts PostgreSQL. Final public end-to-end checks remain necessary. Free hosting can introduce cold starts and resource limits; the simulator runs while the backend is active.

## Technology

React, Vite, JavaScript, CSS, Lucide icons; Node.js 22, Express 5, native WebSockets (ws), PostgreSQL (pg), JWT and bcrypt; Gemini REST API; Docker. Scores come from the simulator, not an external cricket API.

## Local setup

Prerequisites: Node.js 22, npm, PostgreSQL and its psql client. Docker is optional. AI features require a Gemini API key.

```bash
git clone https://github.com/Madhusudan04337/krikbuzz-live.git
cd krikbuzz-live
npm --prefix backend ci
npm --prefix frontend ci
cp -n .env.example backend/.env
```

Edit `backend/.env` privately. Configure DB_* or a direct DATABASE_URL, a unique JWT_SECRET (generate using `openssl rand -hex 32`), and a Gemini API key. Do not commit this file or put secrets in frontend variables. See [.env.example](.env.example).

For a **new local database only**:

```bash
sudo -u postgres createuser --pwprompt krikbuzz_user
sudo -u postgres createdb --owner=krikbuzz_user krikbuzz_live

psql -h 127.0.0.1 -U krikbuzz_user -d krikbuzz_live -W \
  -X -v ON_ERROR_STOP=1 \
  -f backend/database/migrations/001_initial_schema.sql \
  -f backend/database/migrations/002_ball_commentary.sql \
  -f backend/database/migrations/003_ai_daily_usage.sql \
  -f backend/database/seeds/001_demo_match.sql
```

The migrations manage their own transactions. Do not rerun the initial schema on an existing database. If an existing database lacks only the quota ledger, apply migration 003 alone. For a new cloud database, use the private direct connection URL with the same migration files.

Start two terminals from the repository root:

```bash
npm --prefix backend start
```

```bash
npm --prefix frontend run dev
```

Open http://localhost:5173. Vite proxies HTTP and WebSocket traffic to port 5000. Alternatively, build with `npm --prefix frontend run build` and use http://localhost:5000. Run only one server against a given match database.

## Test logins

- Guest: no sign-in required for score, live commentary or historical replay.
- **Try Demo**: click the button in the account bar to create a disposable fan account using the existing rate-limited signup API. Each evaluator gets an independent identity and can test predictions, chat and Ask the Match without providing a personal email or password. No shared secrets or administrator access are provided. Demo sessions use the normal JWT expiry; after signing out, create another demo or register a regular account. Demo contributions remain in the database.
- Fan: create a disposable test account using signup, then log in to test predictions, chat and Ask the Match.
- Example account to create: `fan.test@example.com` with a disposable password of your choice. This is not a pre-provisioned credential; the database seed creates no users.
- Admin (local testing only): create a second account such as `admin.test@example.com`, then promote it in your development database:

```sql
UPDATE users SET role = 'admin' WHERE email = 'admin.test@example.com';
```

Log in again to obtain a token with the updated role. Do not expose admin credentials. Any shared public demo credentials must belong to a verified non-admin test account.

## Feature status

| Requirement | Status |
| --- | --- |
| M1 Authentication and roles | Implemented: signup/login, JWT, password hashing, fan/admin authorization and auth rate limiting. |
| M2 Sequenced live feed | Implemented: persistent deliveries, legal-ball scoring, run rate, innings transitions and looping demo. |
| M3 WebSockets | Implemented; local 50-client and reconnect tests passed. Public latency verification pending. |
| M4 Predictions | Implemented: per-fan/over uniqueness, over locking, settlement (10/3/0 points), live leaderboard. |
| M5 Chat | Implemented: persistent chat, realtime broadcasts, 5 messages/10 seconds, AI moderation; fails closed when moderation is unavailable. |
| M6 AI | Implemented with limitations: grounded asynchronous AI commentary, factual validation, deterministic fallback, intent-based Q&A from PostgreSQL. Free-tier quotas prevent fresh AI commentary for every delivery. Unavailable player-level statistics are refused rather than invented. |
| M7 Responsive UX | Implemented: responsive dashboard, error/loading states and accessibility basics. Final public browser checks pending. |
| Additional — Innings Explorer | Implemented: historical score reconstruction, recorded over map, delivery selector, wicket shortcuts and independent live/replay state; bounded to 500 deliveries per innings. |
| G1 Redis multi-instance, G2 AI innings summary | Not implemented. |
| Listed bonus features (wicket push, offline PWA, voice Ask) | Not implemented; Innings Explorer is additional functionality, not a claim of the listed bonus. |

## REST and WebSocket contract

Protected requests use `Authorization: Bearer <token>`.

| Method | Endpoint | Body / purpose |
| --- | --- | --- |
| GET | /api/health | Health status |
| POST | /api/auth/signup | email, password, name |
| POST | /api/auth/login | email, password |
| GET | /api/matches | Match list and score |
| GET | /api/matches/:id/balls?since=0 | Deliveries after a sequence |
| POST | /api/matches/:id/predictions | innings, over, bucket (0-5, 6-10, 11+) |
| GET | /api/matches/:id/leaderboard | Prediction standings |
| GET | /api/matches/:id/chat | Recent chat |
| POST | /api/matches/:id/chat | text |
| POST | /api/matches/:id/ask | question |
| POST | /api/matches/:id/simulate | Admin-only simulation |
| GET | /api/matches/:id/replay?innings=1&until=10 | Additional read-only historical snapshot |

WebSocket: `/ws?matchId=demo&since=<seq>`. Ball messages contain `type: "ball"` and increasing integer `seq`. Reconnection replays persisted deliveries before resuming live events.

## Tests

```bash
npm --prefix backend test
node --test frontend/tests/*.test.js
npm --prefix frontend run lint
npm --prefix frontend run build
```

Latest reported local results: 112 backend tests passed; four frontend replay navigation tests passed; frontend lint and build passed. A historical local Docker load test completed 50/50 clients and 250/250 deliveries, average latency 11.33 ms, maximum 27 ms, with no observed missing or duplicate deliveries. These are not cloud performance measurements.

With a running backend, from the backend directory:

```bash
BASE_URL=http://127.0.0.1:5000 node scripts/test-reconnect.js
BASE_URL=http://127.0.0.1:5000 node scripts/test-websocket-load.js
```

Replace the base URL with the Render URL to test remote fan-out and reconnect. The scripts derive the matching WebSocket URL. The concurrent simulation test is intended for a controlled environment with an admin token.

## Production configuration

- Render: root Dockerfile, health check /api/health, one application instance, direct Neon DATABASE_URL, JWT_SECRET, GEMINI_API_KEY and server-side AI limits.
- Set FRONTEND_ORIGIN to `https://mdk-krikbuzz-live.netlify.app` exactly (without trailing slash), then redeploy.
- Netlify: root netlify.toml controls the frontend build. Set VITE_BACKEND_URL to `https://krikbuzz-live-backend-6rva.onrender.com` at build time. Never put secrets in Vite variables.
- Apply all migrations and the demo seed to a fresh managed database before starting the server.
- For the free tier, keep AI_COMMENTARY_REQUIRE_VIEWERS=true. Recommended daily application caps: 400 total and 250 commentary attempts. Set conservative per-minute caps to preserve interactive capacity.
- The quota ledger persists across restarts and follows the Pacific calendar. Other consumers of the provider project are not counted.
- Background commentary skips matches with no connected subscribers. All viewers share a batch; factual standard commentary continues when AI is unavailable. Chat and Ask are quota dependent; chat fails closed if moderation cannot run.
- Free-tier hosting does not guarantee continuous availability. Verify the public link and provider capacity throughout evaluation.

## Documentation and AI usage

- [Architecture, diagrams, data model and trade-offs](ARCHITECTURE.md)
- [Assignment specification](PROJECT_SPEC.md)
- [Development progress and test evidence](PROGRESS.md)
- [AI usage log](AI_USAGE.md)
- [Development guidelines](AGENTS.md)

ChatGPT assisted with implementation, architecture, debugging, testing and documentation. Gemini powers runtime commentary, moderation and question classification. The AI usage log records the scope and limitations.
