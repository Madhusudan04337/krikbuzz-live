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
            ) AS extras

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
    const result = await pool.query(
        `SELECT
            b.*,
            i.innings_number AS innings,
            i.batting_team
         FROM balls b
         JOIN innings i ON i.id = b.innings_id
         WHERE b.match_id = $1
         AND b.seq > $2
         ORDER BY b.seq ASC`,
        [matchId, since]
    );

    return result.rows;
}

module.exports = {
    findAllMatches,
    findMatchById,
    findBallsSince
};