const {
    getLeaderboard
} = require("../services/leaderboard.service");

async function listLeaderboard(req, res) {
    try {
        const matchId = req.params.id;

        const leaderboard =
            await getLeaderboard(matchId);

        if (leaderboard === null) {
            return res.status(404).json({
                error: "Match not found"
            });
        }

        return res.status(200).json({
            leaderboard
        });

    } catch (error) {
        console.error(
            "Leaderboard error:",
            error.message
        );

        return res.status(500).json({
            error: "Internal server error"
        });
    }
}

module.exports = {
    listLeaderboard
};