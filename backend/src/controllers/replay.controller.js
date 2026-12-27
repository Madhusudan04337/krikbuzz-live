const { findReplayRows } = require("../repositories/replay.repository");
const { parseReplayQuery, buildReplay } = require("../utils/replay");

async function getReplay(req, res) {
    const query = parseReplayQuery(req.query);

    if (!query) {
        return res.status(400).json({
            error: "Valid innings and until sequence are required"
        });
    }

    try {
        const rows = await findReplayRows(
            req.params.id,
            query.inningsNumber,
            query.untilSeq
        );

        const replay = buildReplay(req.params.id, rows);

        if (!replay) {
            return res.status(404).json({
                error: "Match or innings not found"
            });
        }

        return res.status(200).json(replay);
    } catch (error) {
        console.error("Replay history error:", error.message);
        return res.status(500).json({ error: "Failed to load replay" });
    }
}

module.exports = { getReplay };
