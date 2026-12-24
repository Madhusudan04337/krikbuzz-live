const pool = require("../config/db");

async function updateBallCommentary(
    matchId,
    seq,
    commentary
) {
    const result = await pool.query(
        `
        UPDATE balls
        SET
            commentary = $3,
            commentary_source = 'ai',
            commentary_updated_at = NOW()
        WHERE match_id = $1
          AND seq = $2
          AND commentary_source = 'fallback'
        RETURNING
            match_id,
            seq,
            commentary,
            commentary_source,
            commentary_updated_at
        `,
        [matchId, seq, commentary]
    );

    return result.rows[0] || null;
}

module.exports = {
    updateBallCommentary
};