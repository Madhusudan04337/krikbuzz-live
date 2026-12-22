# Krikbuzz Live — System Architecture

## 1. Architecture Overview

Krikbuzz Live follows a modular monolithic architecture with a React frontend, Node.js backend, PostgreSQL database, and WebSocket-based real-time communication.

## 2. Technology Stack

- Frontend: React
- Backend: Node.js and Express
- Database: PostgreSQL
- Real-time Communication: Native WebSocket protocol using ws
- Authentication: JWT
- AI Integration: LLM API (provider to be finalized)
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
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── repositories/
│   ├── simulator/
│   ├── websocket/
│   ├── utils/
│   ├── app.js
│   └── server.js
├── database/
│   └── migrations/
├── tests/
├── package.json
└── package-lock.json
```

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

Pending.

## 7. Real-Time Communication and Reconnection

Pending detailed implementation design.

## 8. Scalability and Trade-offs

Pending.