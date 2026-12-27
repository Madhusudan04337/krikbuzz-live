# Krikbuzz Live — AI Usage Log

## AI Tools Used

- ChatGPT — Development guidance, architecture,
  implementation, debugging, testing and documentation.
- Google Gemini API — Runtime AI features.

## Day 1 — Project Planning

- Project requirement analysis.
- Technology stack selection.
- Development roadmap.
- Initial documentation.

## Day 2 — Backend Development

- PostgreSQL database design.
- Authentication and authorization.
- Cricket scoring rules and simulator implementation.
- REST API development.
- Unit testing and debugging.

## Day 3 — Real-Time Features

- WebSocket architecture.
- Sequence-based reconnection and replay.
- Concurrent request handling.
- Prediction submission and settlement.
- Leaderboard implementation.
- Integration test design.

## Day 4 — Chat and AI Integration

- Persistent fan chat and rate limiting.
- Gemini-powered chat moderation.
- Non-blocking AI commentary.
- Background task queues and batch processing.
- AI quota protection and fallback commentary.
- Grounded question answering using stored match data.
- Commentary factual validation.
- Prediction recovery correction.
- Backend regression testing.
- Architecture documentation recovery.

## Runtime AI Features

| Feature | AI Responsibility |
|---|---|
| Commentary | Generate commentary from delivery facts |
| Chat moderation | Identify abusive or harmful messages |
| Ask the Match | Classify questions into supported intents |

## Developer Verification

AI-assisted implementations were executed and tested
locally using API requests, PostgreSQL queries,
WebSocket clients and automated tests.

## Known Limitations

- AI generation depends on provider availability and quota.
- Commentary validation is heuristic.
- Unsupported match questions receive a refusal.
- Deterministic fallback commentary is retained when
  AI generation fails.
- Production verification remains pending.

## Day 5 — Replay Intelligence

ChatGPT assisted with the read-only replay API, deterministic score
reconstruction, six replay unit tests, and the React replay panel.
This feature uses stored delivery data; it does not invoke Gemini.

ChatGPT also assisted with the Innings Explorer UI redesign, over grouping,
sequence-based navigation and four frontend navigation unit tests.

## Day 5 — Sustainable AI deployment

ChatGPT assisted with the audience-aware background commentary gate,
the PostgreSQL daily quota reservation, and mocked/no-network tests for
queue behaviour, reservation failure, retry accounting and cancellation.
The provider calls remain grounded in delivery facts. Factual standard
commentary is used when nobody is connected or a quota is exhausted.
Fresh AI commentary for every ball is not guaranteed under the free-tier
daily quota. PostgreSQL migration and deployed provider verification are
still required.


## December 27 — Deployment and submission preparation

ChatGPT assisted with separate frontend/backend deployment configuration,
Netlify production build troubleshooting and submission documentation.
The developer reported 112 passing backend tests after quota protection.
Neon migration 003 was applied; public AI usage and end-to-end behaviour
remain to be verified. Local test results are not public performance results.


## December 27 — Dashboard polish and evaluation access

ChatGPT assisted with compact account controls, shared surface design tokens,
a more compact scoreboard and demo credential generation using browser
cryptography. Four new credential utility tests passed in the patch
workspace. Full frontend build and browser integration are pending.
