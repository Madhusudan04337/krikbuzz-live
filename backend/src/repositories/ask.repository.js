const pool = require("../config/db");

async function getMatchFacts(matchId) {
    const result = await pool.query(
        `
        WITH current_match AS (
            SELECT
                m.id AS match_id,
                m.team_a,
                m.team_b,
                m.status AS match_status,
                m.current_innings,
                m.last_seq,
                i.id AS innings_id,
                i.batting_team,
                i.bowling_team
            FROM matches m
            JOIN innings i
                ON i.match_id = m.id
                AND i.innings_number =
                    m.current_innings
            WHERE m.id = $1
        ),

        innings_stats AS (
            SELECT
                COALESCE(
                    SUM(b.batter_runs + b.extra_runs),
                    0
                ) AS runs,

                COUNT(b.id) FILTER (
                    WHERE b.is_wicket
                ) AS wickets,

                COUNT(b.id) FILTER (
                    WHERE b.is_legal
                ) AS legal_balls,

                COALESCE(
                    SUM(b.extra_runs),
                    0
                ) AS extras,

                COUNT(b.id) FILTER (
                    WHERE b.batter_runs = 4
                ) AS fours,

                COUNT(b.id) FILTER (
                    WHERE b.batter_runs = 6
                ) AS sixes

            FROM current_match cm
            LEFT JOIN balls b
                ON b.innings_id = cm.innings_id
        ),

        previous_innings AS (
            SELECT
                COALESCE(
                    SUM(b.batter_runs + b.extra_runs),
                    0
                ) AS previous_runs

            FROM current_match cm
            JOIN innings i
                ON i.match_id = cm.match_id
                AND i.innings_number =
                    cm.current_innings - 1

            LEFT JOIN balls b
                ON b.innings_id = i.id
        )

        SELECT
            cm.*,
            stats.*,

            CASE
                WHEN cm.current_innings % 2 = 0
                THEN prev.previous_runs + 1
                ELSE NULL
            END AS target

        FROM current_match cm
        CROSS JOIN innings_stats stats
        CROSS JOIN previous_innings prev
        `,
        [matchId]
    );

    return result.rows[0] || null;
}

async function getLastBall(inningsId, lastSeq) {
    const result = await pool.query(
        `
        SELECT
            seq,
            over_number,
            ball_number,
            batter_runs,
            extra_runs,
            extra_type,
            is_wicket,
            is_legal

        FROM balls

        WHERE innings_id = $1
          AND seq <= $2

        ORDER BY seq DESC
        LIMIT 1
        `,
        [inningsId, lastSeq]
    );

    return result.rows[0] || null;
}

async function getLastCompletedOver(
    inningsId,
    lastSeq
) {
    const result = await pool.query(
        `
        SELECT
            over_number,

            SUM(
                batter_runs + extra_runs
            ) AS runs,

            COUNT(*) FILTER (
                WHERE is_wicket
            ) AS wickets,

            COUNT(*) FILTER (
                WHERE is_legal
            ) AS legal_balls,

            SUM(extra_runs) AS extras,

            COUNT(*) AS deliveries

        FROM balls

        WHERE innings_id = $1
          AND seq <= $2

        GROUP BY over_number

        HAVING COUNT(*) FILTER (
            WHERE is_legal
        ) = 6

        ORDER BY over_number DESC
        LIMIT 1
        `,
        [inningsId, lastSeq]
    );

    return result.rows[0] || null;
}

module.exports = {
    getMatchFacts,
    getLastBall,
    getLastCompletedOver
};