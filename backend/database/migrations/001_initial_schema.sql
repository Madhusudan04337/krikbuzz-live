BEGIN;

-- 1. Users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(10) NOT NULL DEFAULT 'fan'
        CHECK (role IN ('fan', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Matches
CREATE TABLE matches (
    id TEXT PRIMARY KEY,
    team_a VARCHAR(100) NOT NULL,
    team_b VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'upcoming'
        CHECK (status IN ('upcoming', 'live', 'completed')),
    current_innings INTEGER NOT NULL DEFAULT 1,
    last_seq BIGINT NOT NULL DEFAULT 0
        CHECK (last_seq >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Innings
CREATE TABLE innings (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    match_id TEXT NOT NULL REFERENCES matches(id),
    innings_number INTEGER NOT NULL
        CHECK (innings_number > 0),
    batting_team VARCHAR(100) NOT NULL,
    bowling_team VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'upcoming'
        CHECK (status IN ('upcoming', 'live', 'completed')),

    UNIQUE (match_id, innings_number),
    UNIQUE (match_id, id)
);

-- 4. Balls
CREATE TABLE balls (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    match_id TEXT NOT NULL REFERENCES matches(id),
    innings_id BIGINT NOT NULL,
    seq BIGINT NOT NULL CHECK (seq > 0),
    over_number INTEGER NOT NULL CHECK (over_number >= 0),
    ball_number INTEGER NOT NULL
        CHECK (ball_number BETWEEN 1 AND 6),
    batter_runs INTEGER NOT NULL DEFAULT 0
        CHECK (batter_runs >= 0),
    extra_runs INTEGER NOT NULL DEFAULT 0
        CHECK (extra_runs >= 0),
    extra_type VARCHAR(20)
        CHECK (extra_type IN (
            'wide', 'no_ball', 'bye', 'leg_bye'
        )),
    is_wicket BOOLEAN NOT NULL DEFAULT FALSE,
    is_legal BOOLEAN NOT NULL DEFAULT TRUE,
    commentary TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (match_id, seq),

    FOREIGN KEY (match_id, innings_id)
        REFERENCES innings(match_id, id)
);

-- 5. Predictions
CREATE TABLE predictions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    innings_id BIGINT NOT NULL REFERENCES innings(id),
    over_number INTEGER NOT NULL CHECK (over_number >= 0),
    bucket VARCHAR(10) NOT NULL
        CHECK (bucket IN ('0-5', '6-10', '11+')),
    points INTEGER NOT NULL DEFAULT 0
        CHECK (points IN (0, 3, 10)),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'settled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, innings_id, over_number)
);

-- 6. Chat messages
CREATE TABLE chat_messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    match_id TEXT NOT NULL REFERENCES matches(id),
    text TEXT NOT NULL
        CHECK (CHAR_LENGTH(TRIM(text)) BETWEEN 1 AND 500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX idx_balls_innings_over
    ON balls(innings_id, over_number);

CREATE INDEX idx_predictions_innings_over
    ON predictions(innings_id, over_number);

CREATE INDEX idx_chat_match_created
    ON chat_messages(match_id, created_at DESC);

COMMIT;