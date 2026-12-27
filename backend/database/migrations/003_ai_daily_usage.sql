BEGIN;

CREATE TABLE IF NOT EXISTS ai_daily_usage (
    usage_date DATE PRIMARY KEY,
    total_requests INTEGER NOT NULL CHECK (total_requests >= 0),
    commentary_requests INTEGER NOT NULL CHECK (
        commentary_requests >= 0 AND commentary_requests <= total_requests
    )
);

COMMIT;
