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

module.exports = {
    createChatMessage
};