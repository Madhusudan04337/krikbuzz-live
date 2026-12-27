const pool = require("../config/db");
const { MAX_REPLAY_DELIVERIES } = require("../utils/replay");

async function findReplayRows(matchId, inningsNumber, untilSeq) {
    const result = await pool.query(`
        WITH selected_innings AS (
            SELECT
                i.id,
                i.match_id,
                i.innings_number,
                i.batting_team,
                i.bowling_team,
                LEAST(m.last_seq, $3::bigint) AS snapshot_seq,
                CASE WHEN i.innings_number % 2 = 0 THEN (
                    SELECT COALESCE(SUM(pb.batter_runs + pb.extra_runs), 0) + 1
                    FROM innings pi
                    LEFT JOIN balls pb ON pb.innings_id = pi.id
                    WHERE pi.match_id = i.match_id
                        AND pi.innings_number = i.innings_number - 1
                ) ELSE NULL END AS target
            FROM innings i
            JOIN matches m ON m.id = i.match_id
            WHERE i.match_id = $1 AND i.innings_number = $2
        )
        SELECT
            b.*,
            s.innings_number AS innings,
            s.batting_team,
            s.bowling_team,
            s.snapshot_seq,
            s.target
        FROM selected_innings s
        LEFT JOIN balls b ON b.innings_id = s.id
            AND b.match_id = s.match_id
            AND b.seq <= s.snapshot_seq
        ORDER BY b.seq ASC
        LIMIT $4
    `, [matchId, inningsNumber, untilSeq, MAX_REPLAY_DELIVERIES + 1]);

    return result.rows;
}

module.exports = { findReplayRows };
