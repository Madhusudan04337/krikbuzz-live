const {
    findAllMatches,
    findMatchById,
    findBallsSince
} = require("../repositories/match.repository");

const {
    calculateOvers,
    calculateRunRate
} = require("../simulator/scoring");

async function getMatches() {
    const matches = await findAllMatches();

    return matches.map(match => {
        const runs = Number(match.runs);
        const legalBalls = Number(match.legal_balls);

        return {
            id: match.id,
            teamA: match.team_a,
            teamB: match.team_b,
            status: match.status,
            currentInnings: match.current_innings,
            battingTeam: match.batting_team,
            bowlingTeam: match.bowling_team,
            lastSeq: Number(match.last_seq),

            scoreboard: {
                runs,
                wickets: Number(match.wickets),
                extras: Number(match.extras),
                legalBalls,
                overs: calculateOvers(legalBalls),
                runRate: calculateRunRate(
                    runs,
                    legalBalls
                )
            }
        };
    });
}

async function getBalls(matchId, since) {
    const match = await findMatchById(matchId);

    if (!match) {
        return null;
    }

    const balls = await findBallsSince(
        matchId,
        since
    );

    return balls.map(ball => ({
        ...ball,
        type: "ball",
        seq: Number(ball.seq),
        battingTeam: ball.batting_team
    }));
}

module.exports = {
    getMatches,
    getBalls
};