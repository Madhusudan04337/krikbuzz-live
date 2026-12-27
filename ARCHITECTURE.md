# Krikbuzz Live — System Architecture

## 1. Architecture Overview

Krikbuzz Live follows a modular monolithic architecture with a React frontend, Node.js backend, PostgreSQL database, and WebSocket-based real-time communication.

## 2. Technology Stack

- Frontend: React
- Backend: Node.js and Express
- Database: PostgreSQL
- Real-time Communication: Native WebSocket protocol using ws
- Authentication: JWT
- AI Integration: Google Gemini API (configured model: gemini-3.5-flash-lite)
- Version Control: Git and GitHub

## 3. System Architecture Diagram

```mermaid
flowchart TD
    A["React Frontend"]

    subgraph Backend["Node.js + Express Backend"]
        direction TB
        B["REST API"]
        C["WebSocket Hub"]
        D["Business Logic Layer<br/>Auth · Matches · Predictions · Chat"]
        E["Ball Simulator"]
        F["AI Service"]
        G["Data Access Layer"]

        B --> D
        E --> D
        D --> C
        D --> G
        D --> F
    end

    A <-->|HTTP / REST| B
    C -->|Live Updates| A
    G <--> H[("PostgreSQL")]
    F <--> I["LLM Provider"]
```

## 4. Backend Folder Structure

```text
backend/
├── src/
│   ├── config/          # ai.js, db.js
│   ├── controllers/     # ask, auth, chat, leaderboard, match, prediction
│   ├── middleware/      # auth, askRateLimit, chatRateLimit
│   ├── repositories/    # ask, chat, commentary, leaderboard, match, prediction, user
│   ├── routes/          # auth.routes.js, match.routes.js
│   ├── services/
│   │   ├── ai/          # ask.intent, ask, commentary, moderation services
│   │   ├── ask.service.js
│   │   ├── auth.service.js
│   │   ├── chat.service.js
│   │   ├── commentary.processor.js
│   │   ├── leaderboard.service.js
│   │   ├── match.service.js
│   │   ├── prediction.service.js
│   │   ├── prediction.settlement.service.js
│   │   └── simulator.service.js
│   ├── simulator/       # ball.generator, commentary, scoring, simulator
│   ├── utils/           # aiRateLimiter, ask.answers, ask.intents,
│   │                    # commentary.validator, prediction, taskQueue
│   ├── websocket/       # ws.hub.js, ws.server.js
│   └── server.js
├── database/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   └── 002_ball_commentary.sql
│   └── seeds/001_demo_match.sql
├── scripts/             # integration tests and prediction recovery
├── tests/               # eight unit test files
├── package.json
└── package-lock.json
```

The tree summarizes the current backend. The role of the additional `services/ai/ask.service.js` file has not been verified; the documented Ask flow uses `services/ask.service.js` and `services/ai/ask.intent.service.js`.

## 5. Architectural Decisions

- Use modular monolithic architecture to reduce development and deployment complexity.
- Separate business logic, API handling, and database operations.
- Use PostgreSQL as the persistent source of truth.
- Persist ball events before broadcasting them.
- Use sequential event IDs to support WebSocket reconnection and replay.
- Enforce authentication and authorization on the server.
- Generate AI commentary asynchronously without blocking the live ball feed.
- Ground AI answers in stored match data.
- Prioritize mandatory features before optional scaling features.

## 6. Database Design

PostgreSQL is the persistent source of truth for the application.

### Database Tables

| Table | Responsibility |
|---|---|
| users | User accounts, password hashes, and roles |
| matches | Match metadata and sequence tracking |
| innings | Innings information and batting/bowling teams |
| balls | Persistent ball events and AI commentary |
| predictions | User predictions, settlement status, and points |
| chat_messages | Approved fan chat messages |

### Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ PREDICTIONS : submits
    USERS ||--o{ CHAT_MESSAGES : sends
    MATCHES ||--o{ INNINGS : contains
    MATCHES ||--o{ BALLS : tracks
    INNINGS ||--o{ BALLS : contains
    INNINGS ||--o{ PREDICTIONS : receives
    MATCHES ||--o{ CHAT_MESSAGES : receives
```

### Data Integrity

- UUID primary keys for users.
- Unique email addresses for user accounts.
- Server-controlled fan and admin roles.
- Unique match-level ball sequence numbers.
- Composite foreign keys to prevent cross-match innings references.
- One prediction per user, innings, and over.
- Valid prediction buckets: 0-5, 6-10, and 11+.
- Valid prediction points: 0, 3, and 10.
- New deliveries are persisted with fallback commentary; legacy rows may contain null commentary. Migration 002 adds commentary_source and commentary_updated_at.
- Zero-based over numbering.
- Continuous innings numbering across simulated match cycles.
- Continuous ball sequence numbering without resetting between innings.

### Database Indexing

- Unique composite index on match_id and seq for efficient event replay.
- Composite index on innings_id and over_number for ball aggregation.
- Composite index on innings_id and over_number for prediction settlement.
- Composite index on match_id and created_at for chat history.

### Database Migrations

The initial database schema is maintained in:

`backend/database/migrations/001_initial_schema.sql`

The initial migration creates six tables and 14 indexes, including indexes automatically generated by primary key and unique constraints.

The initial migration has been applied and verified in PostgreSQL 18. Migration `backend/database/migrations/002_ball_commentary.sql` adds commentary source and update timestamp columns and has also been applied locally.

### Database Seeding

The initial demo match is created using:

`backend/database/seeds/001_demo_match.sql`

The seed creates:

- Match ID: demo
- Team A: India
- Team B: Australia
- Initial match status: live
- Initial innings: 1
- Initial sequence number: 0

The seed uses conflict handling to prevent duplicate records and avoid resetting existing match progress.

## 7. Real-Time Communication Architecture

### 7.1 WebSocket Connection

Endpoint:

`/ws?matchId=demo&since=<seq>`

The WebSocket server shares the same HTTP server as the Express REST API.

Clients subscribe to individual matches and receive sequenced ball events.

### 7.2 Event Broadcasting

1. Simulator generates a delivery.
2. PostgreSQL transaction persists the delivery.
3. Match sequence number is updated.
4. Transaction commits successfully.
5. WebSocket hub broadcasts the event to subscribed clients.

PostgreSQL remains the source of truth.

### 7.3 Reconnection and Replay

Clients maintain the last successfully processed sequence number.

During reconnection:

1. Validate the match ID and sequence number.
2. Register the client in replay mode.
3. Buffer incoming live deliveries.
4. Retrieve historical deliveries from PostgreSQL.
5. Merge historical and buffered deliveries.
6. Sort events by sequence number.
7. Remove duplicate deliveries.
8. Switch the client to live mode.

This prevents missed deliveries during the transition between historical replay and live broadcasting.

### 7.4 Concurrent Event Ordering

A per-match Promise-based execution queue serializes simulation requests within a single backend instance.

PostgreSQL row-level locking protects sequence updates and database consistency.

The next simulation request executes only after the previous transaction and event publication finish.

### 7.5 Historical Scoreboard Reconstruction

PostgreSQL CTEs and window functions reconstruct cumulative scoreboard values for historical deliveries.

Historical and live events contain consistent scoreboard information, including runs, wickets, extras, legal deliveries, overs, run rate and chase target.

### 7.6 Performance Verification

Local integration testing verified:

- 50 concurrent WebSocket clients.
- 250 delivered events.
- Average latency: 15.38 ms.
- Maximum latency: 28 ms.
- Successful reconnection after a 15-second disconnection.
- 10 concurrent admin simulation requests.
- No missing, duplicate or out-of-order deliveries observed.

### 7.7 Trade-offs

The current architecture uses in-memory subscriptions and per-match execution queues for simplicity.

Distributed coordination is required when deploying multiple backend instances. Redis Pub/Sub is a potential scaling enhancement, alongside a coordinated simulator and ordered event publication strategy.

Historical reconstruction queries may require optimization as stored match history grows.

Production latency and scalability testing remain pending.

## 8. Scalability and Trade-offs

The current deployment design targets one backend instance. In-memory subscriptions, simulation queues, AI queues and rate limits are process-local.

For larger audiences, introduce distributed event coordination (such as Redis Pub/Sub), a single coordinated simulator, shared rate limits and bounded replay/backpressure. PostgreSQL remains the durable replay source. Historical window queries and leaderboard aggregation require profiling as history grows. Production capacity and multi-instance ordering have not been verified.

## 9. Authentication and Authorization

### Authentication

- Users register using their name, email, and password.
- Passwords are hashed using bcrypt with a cost factor of 12.
- JWT tokens are generated after successful signup or login.
- JWT tokens expire after 24 hours under the current configuration.
- Protected endpoints require a Bearer token.
- Parameterized SQL queries prevent SQL injection.

### Authorization

- Supported roles: fan and admin.
- Public signup always creates a fan account.
- Admin privileges are assigned through controlled database operations.
- Authentication middleware verifies JWT signatures and expiration.
- Authorization middleware checks the user's current database role.
- Unauthenticated requests return HTTP 401.
- Unauthorized role access returns HTTP 403.

### Security Verification

All 11 manual authentication and authorization tests passed, including duplicate email handling, password hashing, invalid tokens, privilege escalation prevention, and role-based access.

Authentication and authorization middleware are integrated into the admin-only simulation endpoint.

All four simulation endpoint tests passed:

| Test | Expected Status | Result |
|---|---|---|
| Unauthenticated request | 401 Unauthorized | Passed |
| Fan account request | 403 Forbidden | Passed |
| Admin account request | 200 OK | Passed |
| Unknown match request by admin | 404 Not Found | Passed |

Authentication now protects predictions, chat and Ask. Predictions and chat require the fan role; Ask accepts authenticated users. Production admin provisioning and login rate limiting remain pending.

## 10. REST API Architecture

The backend follows a layered architecture:

Routes → Controllers → Services → Repositories → PostgreSQL

The simulator service uses a dedicated database transaction for atomic delivery persistence and match state updates.

### API Request Flow

```mermaid
flowchart TD
    A["Client Request"]
    B["Express Routes"]
    C["Authentication and Authorization<br/>For Protected Endpoints"]
    D["Controllers"]
    E["Services"]
    F["Repositories"]
    G[("PostgreSQL")]

    A --> B
    B -->|Protected| C
    C --> D
    B -->|Public| D
    D --> E
    E --> F
    F <--> G
    E <-->|Simulator Transaction| G
```

### Implemented API Endpoints

| Method | Endpoint | Access |
|---|---|---|
| GET | /api/health | Public |
| POST | /api/auth/signup | Public |
| POST | /api/auth/login | Public |
| GET | /api/matches | Public |
| GET | /api/matches/:id/balls?since=seq | Public |
| POST | /api/matches/:id/simulate | Admin only |
| POST | /api/matches/:id/predictions | Fan |
| GET | /api/matches/:id/leaderboard | Public |
| POST | /api/matches/:id/chat | Fan |
| POST | /api/matches/:id/ask | Authenticated |

### API Design Decisions

- Parameterized SQL queries prevent SQL injection.
- Database transactions ensure atomic ball persistence.
- Row-level locking prevents conflicting sequence updates.
- Ball history uses ascending sequence numbers for reliable replay.
- Automatic and manual simulation reuse the same simulator service.
- Match listing retrieves the current scoreboard from persistent ball data.
- WebSocket broadcasting occurs after successful database commits.

### Ball Simulator

The ball simulator generates cricket deliveries automatically for the always-live demo match.

#### Simulator Features

- Generates deliveries automatically every three seconds under normal operation.
- Uses weighted random probabilities for cricket outcomes.
- Supports dot balls, singles, doubles, triples, boundaries, wickets, wides, and no-balls.
- Calculates runs, wickets, extras, overs, and run rate.
- Excludes illegal deliveries from the legal ball count.
- Automatically transitions between innings.
- Supports target-based chase completion.
- Maintains continuous match cycles and sequence numbers.
- Persists every generated delivery in PostgreSQL.
- Prevents overlapping automatic simulator executions.
- Supports manual delivery generation through an admin-only API.

### Simulator Execution Flow

```mermaid
flowchart TD
    A["Automatic Timer or Admin Request"]
    B["Begin Database Transaction"]
    C["Lock Match Record"]
    D["Read Current Innings and Score"]
    E["Generate Random Delivery"]
    F["Assign Next Sequence Number"]
    G["Persist Ball Event"]
    H["Calculate Updated Scoreboard"]
    I{"Innings Complete?"}
    J["Complete Current Innings"]
    K["Create Next Innings"]
    L["Commit Database Transaction"]
    M["Return Persisted Ball Event"]
    N["WebSocket Broadcast"]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    H --> I
    I -->|Yes| J
    J --> K
    K --> L
    I -->|No| L
    L --> M
    M --> N
```

### Cricket Scoring Rules

- Each innings supports a maximum of 20 overs.
- Each over contains six legal deliveries.
- An innings ends after 10 wickets or 20 completed overs.
- A chasing innings also ends when the target is reached.
- Wides and no-balls add extra runs without increasing the legal delivery count.
- Run rate is calculated using total runs and legal deliveries.
- Over notation represents completed overs and remaining legal deliveries.

### Sequence-Based Ball History

The ball history endpoint retrieves all deliveries after the provided sequence number.

Example:

`GET /api/matches/demo/balls?since=210`

The endpoint returns deliveries with sequence numbers greater than 210 in ascending order.

- Sequence numbers are unique within each match.
- Sequence numbers continue across innings and match cycles.
- Invalid sequence numbers return HTTP 400.
- Unknown matches return HTTP 404.
- Requests with no missed deliveries return an empty balls array.
- Historical deliveries are retrieved directly from PostgreSQL.

This mechanism provides the foundation for WebSocket reconnection and missed-event replay.

### Testing and Verification

| Component | Result |
|---|---|
| Scoring engine unit tests | 8/8 passed |
| Ball generator unit tests | 6/6 passed |
| Match listing API | Passed |
| Ball history API tests | 4/4 passed |
| Admin simulation API tests | 4/4 passed |
| Database persistence | Verified |
| Automatic innings transition | Verified |
| Continuous match cycling | Verified |
| Sequence continuity | Verified |

A ball history test successfully retrieved 137 consecutive deliveries from sequence 211 through 347 without missing or incorrectly ordered events.

### Current Limitations

- Ball history retrieval does not yet use pagination or batching.
- The simulator implements simplified cricket rules.
- Production API contract, load and end-to-end verification remain pending.
- Frontend integration is pending.

## 11. Prediction and Leaderboard Architecture

Fans submit one prediction per innings and upcoming over using buckets `0-5`, `6-10`, or `11+`. The server locks the match row, checks the prediction window and inserts under a unique constraint. Predictions lock when the target over starts.

```mermaid
flowchart TD
    A[Fan prediction] --> B[Authentication and validation]
    B --> C[Lock match row]
    C --> D{Window open?}
    D -->|Yes| E[Persist prediction]
    D -->|No| F[HTTP 409]
    E --> G[(PostgreSQL)]
```

Settlement runs inside the simulator transaction when an over or innings completes. Actual runs include extras. Correct buckets earn 10 points, adjacent buckets 3, and other buckets 0. Partial final overs use actual runs; unplayed predictions receive zero points.

```mermaid
flowchart TD
    A[Over or innings completes] --> B[Calculate actual runs]
    B --> C[Settle pending predictions]
    C --> D[Commit transaction]
    D --> E[Aggregate leaderboard]
    E --> F[Broadcast leaderboard snapshot]
```

Rank by total points descending, correct predictions descending, then user ID ascending. Pending predictions are excluded. Leaderboard events are not sequenced ball events; reconnecting clients fetch the current REST snapshot. The recovery script settles eligible historical predictions idempotently; distinct delivery counts prevent join multiplication. Full multi-user recovery and ranking tests remain pending.

## 12. Real-Time Fan Chat

Chat requires an authenticated fan. The per-user limit is five requests per ten seconds. Input is trimmed and limited to 500 characters. Gemini moderates before persistence; approved messages are stored and broadcast to match subscribers. Rejected content returns HTTP 422, rate limiting returns 429, and unavailable moderation returns 503.

```mermaid
flowchart TD
    A[Chat request] --> B[JWT and fan role]
    B --> C[Rate limiter]
    C --> D[Input and match validation]
    D --> E[Gemini moderation]
    E -->|Approved| F[(PostgreSQL)]
    E -->|Rejected| G[HTTP 422]
    E -->|Unavailable| H[HTTP 503]
    F --> I[Match WebSocket broadcast]
```

Moderation is fail-closed. Chat history retrieval and missed-message replay are not implemented. Rate limits are process-local.

## 13. Non-Blocking AI Commentary

Each new delivery is persisted with deterministic fallback commentary and broadcast after commit. AI enrichment is queued asynchronously. Batches collect three deliveries or flush after nine seconds; the queue has two workers and at most 20 pending batches. AI updates are persisted and broadcast by original sequence number.

```mermaid
flowchart TD
    A[Generate delivery] --> B[Create fallback commentary]
    B --> C[Persist and commit]
    C --> D[Broadcast ball]
    D --> E[Enqueue commentary batch]
    E --> F[Quota limiter and Gemini]
    F --> G{Valid commentary?}
    G -->|Yes| H[Update stored commentary]
    H --> I[Broadcast commentary update]
    G -->|No or failure| J[Retain fallback]
```

The validator checks selected factual inconsistencies against delivery data, but is heuristic. Batch sequence identifiers are checked for missing or duplicate results. Clients should merge commentary by sequence and tolerate updates arriving before replayed balls. Missed commentary updates require refreshing stored history.

## 14. Grounded Ask the Match

Authenticated users may submit three requests per minute. Gemini classifies questions into predefined intents; the backend retrieves match facts using parameterized read-only SQL and formats answers deterministically. Supported topics include current score, wickets, overs, run rate, extras, boundaries, last delivery, last completed over, target, runs required, required run rate, remaining balls and match status.

```mermaid
flowchart TD
    A[Question] --> B[JWT and rate limiter]
    B --> C[Validate input and match]
    C --> D[Gemini intent classification]
    D --> E{Supported intent?}
    E -->|Yes| F[Read stored match facts]
    F --> G[Deterministic answer formatter]
    E -->|No| H[Unsupported question response]
    G --> I[API response]
    H --> I
```

The model neither writes SQL nor supplies final numerical statistics. Unsupported questions receive a refusal; provider failures return HTTP 503. Classification can still misinterpret a question. Arbitrary historical/player statistics and multi-intent questions are not supported.

## 15. AI Reliability and Trade-offs

- Runtime AI uses the configured Gemini model; API credentials remain in environment variables.
- Global AI request budget: 14 per minute; commentary budget: 8 per minute, reserving capacity for interactive features.
- HTTP 429 triggers cooldown (default 60 seconds); selected transient server errors receive bounded retries (up to three attempts total).
- AI commentary failures retain fallback; moderation fails closed; Ask returns an unavailable response on classification failure.
- Queue overflow or restart may lose pending enrichment work, but persisted deliveries remain available.
- Local quotas do not account for other applications or instances. Continuous daily AI capacity must be verified before deployment.

### Local Verification (Day 4)

| Check | Result |
|---|---|
| Unit tests | 91/91 passed |
| Ask API integration with rate limiter | 11/11 passed |
| AI moderation | 7/7 passed |
| AI intent classification | 6/6 passed |
| Commentary validator (included in unit tests) | 24/24 passed |
| Live commentary regression | 12 consecutive deliveries |
| Sample AI commentary persistence | 12/12 |
| Average / maximum delivery interval | 3002.09 / 3019 ms |
| Earlier WebSocket load test | 50 clients, 250/250 deliveries |

The measured delivery intervals are slightly above three seconds; a strict three-second production guarantee has not been established. AI coverage in the sample does not guarantee continuous AI coverage. M1–M6 core features are implemented and locally tested. M7 frontend, production deployment, public-link acceptance and production performance verification remain pending.
## Production Container Architecture

The application uses a multi-stage Docker build.

- Build stage compiles the React frontend using Vite.
- Production stage installs backend production dependencies.
- Express serves the compiled frontend and REST APIs.
- WebSocket connections use the same application server.
- The container runs as a non-root user.
- PostgreSQL provides persistent application state.
- Docker health checks use GET /api/health.
- SIGTERM triggers graceful application shutdown.

### Single-Instance Deployment Constraint

The simulator and WebSocket hub currently operate within
a single application process.

Running multiple application instances against the same
database can produce separate delivery broadcasts and
cause sequence gaps for connected WebSocket clients.

The current deployment must therefore use one continuously
running application instance.

Future horizontal scaling requires:

- Distributed simulator ownership or leader election.
- Shared event broadcasting through Redis Pub/Sub.
- Distributed rate limiting.
- Reliable event ordering and replay coordination.

### Restart Recovery

Match state, innings, deliveries and sequence numbers
are persisted in PostgreSQL.

After a graceful shutdown and restart, the simulator
continues from the last committed match state.

WebSocket clients reconnect using their last received
sequence number to recover missed deliveries.

## Single-Instance Protection

The application uses a PostgreSQL session-level advisory
lock to prevent multiple application instances from
running independent simulators against the same database.

- A dedicated PostgreSQL connection holds the advisory lock.
- The lock is acquired before the WebSocket server and
  simulator start.
- Duplicate protected instances fail during startup.
- Losing the lock connection terminates the application.
- Graceful shutdown releases the lock before closing
  the PostgreSQL connection pool.
- Restarting the application resumes the persisted
  match sequence.

### Trade-offs

- One database pool connection is reserved for the lock.
- A session-compatible PostgreSQL connection is required.
- All application instances must implement the same lock.
- This architecture intentionally supports one active
  application instance.
- Horizontal scaling would require simulator leader
  election and distributed WebSocket event broadcasting.

## Innings Explorer (Replay Intelligence)

A separate read-only endpoint, GET /api/matches/:id/replay?innings=N&until=S,
queries a selected innings up to a captured sequence number. The database
returns a consistent snapshot bounded by the committed match sequence,
with at most 500 deliveries (explicit truncation if exceeded). A single
linear pass reconstructs scorecards using existing cricket scoring helpers;
illegal deliveries add runs but do not advance legal-ball counts.

The React replay panel holds its own snapshot and slider state. It never
changes the live WebSocket cursor, prediction window, or live scoreboard.
No new AI calls, dependencies, or database migrations are required.
Live Sync Proof and offline scorecard support are separate future steps.

The Innings Explorer over map groups stored deliveries by their original
over and reports runs, wickets and legal-delivery counts. Over selection,
delivery selection, wicket shortcuts and the slider share one position
in the captured replay array. Sequences distinguish repeated ball numbers
caused by wides and no-balls.

## Demand-aware AI commentary and daily quota protection

The simulator always persists each delivery and factual fallback commentary
before scheduling AI work. With AI_COMMENTARY_REQUIRE_VIEWERS=true (default),
the commentary processor collects and dispatches batches only when that match
has an open WebSocket subscriber. It rechecks demand at queue execution and
before each provider attempt. Replays do not trigger new AI requests. One
validated commentary update is shared by all subscribers.

All Gemini requests, including Ask, moderation and retries, reserve a daily
request in PostgreSQL before being sent. Migration 003_ai_daily_usage.sql is
required on each database. An atomic UPSERT enforces the app's limits across
restarts using the America/Los_Angeles calendar date. Defaults are
AI_MAX_REQUESTS_PER_DAY=400 and AI_COMMENTARY_MAX_REQUESTS_PER_DAY=250.
The existing per-minute caps and quota cooldown remain in effect.
Reservation failure prevents the provider call; a reservation is retained
even if the call is cancelled or the result fails. This is deliberately
conservative. Separate databases or external consumers of a shared Gemini
project are not included in this application's ledger.

The free-tier quota cannot sustain freshly generated AI commentary for every
delivery around the clock. Standard commentary remains available for idle,
rate-limited and failed deliveries, and may appear on historical replay.
A separate daily commentary cap reserves room for interactive requests.
A normal WebSocket disconnect stops future queued requests; an already
dispatched request may finish and a half-open socket can take until the
heartbeat timeout to be removed.


## Production Deployment — Netlify, Render and Neon

```mermaid
flowchart LR
    Fan[Browser / React] -->|HTTPS static assets| Netlify[Netlify]
    Fan -->|HTTPS REST + WSS| Render[Render: single Node.js Docker process]
    Render -->|SQL / direct connection| Neon[(Neon PostgreSQL)]
    Render -->|Bounded requests| Gemini[Gemini API]
    Render -->|Built React alternative| Fan
```

Render serves HTTP and WebSockets on one listener. Netlify serves a separate
frontend build using the configured public backend URL. REST CORS allows
the exact configured frontend origin. Database and Gemini secrets stay on
the backend. The Docker image retains a same-origin frontend alternative.

Use one application instance, protected by a PostgreSQL session advisory
lock. Use a direct database connection for the lock; transaction-mode
pooling is unsuitable for persistent session ownership.

### Data model addition: AI request budget

ai_daily_usage stores one row per Pacific-calendar date, with total and
commentary request counts. Migration 003 adds the ledger. An atomic
conditional upsert reserves attempts before calling Gemini, including
retries. If reservation fails or a cap is reached, the call is not made.
In-process RPM limits and viewer demand complement the durable counter.

### Deployment trade-offs

- Static hosting loads the frontend independently but does not eliminate
  backend cold starts; it also requires correct CORS configuration.
- Free-tier availability and AI quota are limited. Local load results
  do not establish remote latency or uptime.
- PostgreSQL persists scores, predictions and chat. Redis-based distributed
  fan-out remains future work.
- Demand-aware batching and standard fallback commentary preserve live
  scoring at the expense of guaranteed fresh AI coverage for every ball.


### Quick demo access

The frontend can generate an independent disposable fan identity using
browser cryptographic randomness and submit it to the existing signup
endpoint. The server applies the normal signup rate limits, password
hashing, JWT issuance and fan-only default role. No configured public
password, new authentication endpoint or database migration is needed.
The session remains subject to normal JWT expiry; persistent demo records
are retained like standard fan records. A repeat visit after sign-out can
create another demo account. Production cleanup/retention is future work.
