const pool = require("../config/db");

async function findAllMatches() {
    const result = await pool.query(`
        SELECT
            m.id,
            m.team_a,
            m.team_b,
            m.status,
            m.current_innings,
            m.last_seq,
            i.batting_team,
            i.bowling_team,

            COALESCE(
                SUM(b.batter_runs + b.extra_runs), 0
            ) AS runs,

            COUNT(b.id) FILTER (
                WHERE b.is_wicket
            ) AS wickets,

            COUNT(b.id) FILTER (
                WHERE b.is_legal
            ) AS legal_balls,

            COALESCE(
                SUM(b.extra_runs), 0
            ) AS extras,

            MAX(b.over_number) AS last_over_number,

            CASE
                WHEN i.innings_number % 2 = 0
                THEN (
                    SELECT COALESCE(
                        SUM(pb.batter_runs + pb.extra_runs), 0
                    ) + 1
                    FROM innings pi
                    LEFT JOIN balls pb
                        ON pb.innings_id = pi.id
                    WHERE pi.match_id = m.id
                    AND pi.innings_number = i.innings_number - 1
                )
                ELSE NULL
            END AS target

        FROM matches m

        LEFT JOIN innings i
            ON i.match_id = m.id
            AND i.innings_number = m.current_innings

        LEFT JOIN balls b
            ON b.innings_id = i.id

        GROUP BY m.id, i.id

        ORDER BY m.created_at DESC
    `);

    return result.rows;
}

async function findMatchById(matchId) {
    const result = await pool.query(
        `SELECT * FROM matches WHERE id = $1`,
        [matchId]
    );

    return result.rows[0];
}

async function findBallsSince(matchId, since) {
    const result = await pool.query(`
        WITH innings_totals AS (
            SELECT
                innings_id,
                SUM(batter_runs + extra_runs) AS total_runs
            FROM balls
            WHERE match_id = $1
            GROUP BY innings_id
        ),

        ball_history AS (
            SELECT
                b.*,
                i.innings_number AS innings,
                i.batting_team,

                SUM(b.batter_runs + b.extra_runs)
                    OVER delivery_window AS total_runs,

                COUNT(*) FILTER (WHERE b.is_wicket)
                    OVER delivery_window AS total_wickets,

                COUNT(*) FILTER (WHERE b.is_legal)
                    OVER delivery_window AS legal_balls,

                SUM(b.extra_runs)
                    OVER delivery_window AS total_extras,

                CASE
                    WHEN i.innings_number % 2 = 0
                    THEN COALESCE(previous_total.total_runs, 0) + 1
                    ELSE NULL
                END AS target

            FROM balls b

            JOIN innings i
                ON i.id = b.innings_id

            LEFT JOIN innings previous_innings
                ON previous_innings.match_id = i.match_id
                AND previous_innings.innings_number =
                    i.innings_number - 1

            LEFT JOIN innings_totals previous_total
                ON previous_total.innings_id =
                    previous_innings.id

            WHERE b.match_id = $1

            WINDOW delivery_window AS (
                PARTITION BY b.innings_id
                ORDER BY b.seq
                ROWS BETWEEN UNBOUNDED PRECEDING
                AND CURRENT ROW
            )
        )

        SELECT *
        FROM ball_history
        WHERE seq > $2
        ORDER BY seq ASC
    `, [matchId, since]);

    return result.rows;
}

module.exports = {
    findAllMatches,
    findMatchById,
    findBallsSince
};