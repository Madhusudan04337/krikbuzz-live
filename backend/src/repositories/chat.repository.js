const pool = require("../config/db");

async function createChatMessage(matchId, userId, text) {
    const result = await pool.query(
        `INSERT INTO chat_messages (
            match_id,
            user_id,
            text
        )
        VALUES ($1, $2, $3)
        RETURNING *`,
        [matchId, userId, text]
    );

    return result.rows[0];
}

async function findRecentChatMessages(matchId, limit = 100) {
    const result = await pool.query(
        `SELECT *
         FROM (
            SELECT
                cm.id,
                cm.match_id,
                cm.user_id,
                u.name,
                cm.text,
                cm.created_at
            FROM chat_messages cm
            JOIN users u ON u.id = cm.user_id
            WHERE cm.match_id = $1
            ORDER BY cm.id DESC
            LIMIT $2
         ) AS recent_messages
         ORDER BY id ASC`,
        [matchId, limit]
    );

    return result.rows;
}

module.exports = {
    createChatMessage,
    findRecentChatMessages
};