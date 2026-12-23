const pool = require("../config/db");

async function findLeaderboard(matchId, db = pool) {
    const result = await db.query(
        `SELECT
            u.id AS user_id,
            u.name,
            SUM(p.points) AS total_points,
            COUNT(p.id) AS total_predictions,
            COUNT(p.id) FILTER (
                WHERE p.points = 10
            ) AS correct_predictions,
            COUNT(p.id) FILTER (
                WHERE p.points = 3
            ) AS adjacent_predictions
         FROM predictions p
         JOIN users u ON u.id = p.user_id
         JOIN innings i ON i.id = p.innings_id
         WHERE i.match_id = $1
         AND p.status = 'settled'
         GROUP BY u.id, u.name
         ORDER BY
            total_points DESC,
            correct_predictions DESC,
            u.id ASC`,
        [matchId]
    );

    return result.rows;
}

module.exports = {
    findLeaderboard
};