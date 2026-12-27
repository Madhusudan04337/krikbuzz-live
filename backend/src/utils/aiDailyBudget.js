const MAX_DAILY_REQUESTS = Number(
    process.env.AI_MAX_REQUESTS_PER_DAY || 400
);
const MAX_DAILY_COMMENTARY_REQUESTS = Number(
    process.env.AI_COMMENTARY_MAX_REQUESTS_PER_DAY || 250
);

if (
    !Number.isSafeInteger(MAX_DAILY_REQUESTS) ||
    MAX_DAILY_REQUESTS < 1 ||
    !Number.isSafeInteger(MAX_DAILY_COMMENTARY_REQUESTS) ||
    MAX_DAILY_COMMENTARY_REQUESTS < 1 ||
    MAX_DAILY_COMMENTARY_REQUESTS > MAX_DAILY_REQUESTS
) {
    throw new Error("Invalid daily AI budget configuration");
}

// The atomic upsert preserves the daily count across restarts and
// concurrent requests. Dates follow the provider's Pacific calendar.
const RESERVE_REQUEST_SQL = `
    INSERT INTO ai_daily_usage (
        usage_date, total_requests, commentary_requests
    )
    VALUES (
        (CURRENT_TIMESTAMP AT TIME ZONE 'America/Los_Angeles')::date,
        1, $1
    )
    ON CONFLICT (usage_date) DO UPDATE
    SET total_requests = ai_daily_usage.total_requests + 1,
        commentary_requests = ai_daily_usage.commentary_requests + $1
    WHERE ai_daily_usage.total_requests < $2
      AND ($1 = 0 OR ai_daily_usage.commentary_requests < $3)
    RETURNING total_requests
`;

async function reserveDailyAIRequest(
    feature,
    query = (...args) => require("../config/db").query(...args)
) {
    const result = await query(RESERVE_REQUEST_SQL, [
        feature === "commentary" ? 1 : 0,
        MAX_DAILY_REQUESTS,
        MAX_DAILY_COMMENTARY_REQUESTS
    ]);

    return result.rowCount === 1;
}

module.exports = { reserveDailyAIRequest };
