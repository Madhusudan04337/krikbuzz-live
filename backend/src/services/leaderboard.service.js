const {
    findLeaderboard
} = require("../repositories/leaderboard.repository");

const {
    findMatchById
} = require("../repositories/match.repository");

async function buildLeaderboard(matchId, client) {
    const rows = await findLeaderboard(
        matchId,
        client
    );

    return rows.map((row, index) => ({
        rank: index + 1,
        userId: row.user_id,
        name: row.name,
        points: Number(row.total_points),
        totalPredictions: Number(row.total_predictions),
        correctPredictions: Number(row.correct_predictions),
        adjacentPredictions: Number(row.adjacent_predictions)
    }));
}

async function getLeaderboard(matchId) {
    const match = await findMatchById(matchId);

    if (!match) {
        return null;
    }

    return buildLeaderboard(matchId);
}

module.exports = {
    getLeaderboard,
    buildLeaderboard
};