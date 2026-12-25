const {
    findAllMatches,
    findMatchById,
    findBallsSince
} = require("../repositories/match.repository");

const {
    calculateOvers,
    calculateRunRate,
    isInningsComplete
} = require("../simulator/scoring");

async function getMatches() {
    const matches = await findAllMatches();

    return matches.map(match => {
        const runs = Number(match.runs);
        const legalBalls = Number(match.legal_balls);

        const target = match.target == null
            ? null
            : Number(match.target);

        const scoreboard = {
            runs,
            wickets: Number(match.wickets),
            extras: Number(match.extras),
            legalBalls,
            overs: calculateOvers(legalBalls),
            runRate: calculateRunRate(
                runs,
                legalBalls
            )
        };

        return {
            id: match.id,
            teamA: match.team_a,
            teamB: match.team_b,
            status: match.status,
            currentInnings: match.current_innings,
            battingTeam: match.batting_team,
            bowlingTeam: match.bowling_team,
            lastSeq: Number(match.last_seq),

            target,

            lastOverNumber: match.last_over_number == null
                ? null
                : Number(match.last_over_number),

            inningsCompleted: isInningsComplete(
                scoreboard,
                target
            ),

            scoreboard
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

    return balls.map(ball => {
        const {
            total_runs,
            total_wickets,
            total_extras,
            legal_balls,
            target,
            batting_team,
            ...delivery
        } = ball;

        const runs = Number(total_runs);
        const legalBalls = Number(legal_balls);

        const scoreboard = {
            runs,
            wickets: Number(total_wickets),
            extras: Number(total_extras),
            legalBalls,
            overs: calculateOvers(legalBalls),
            runRate: calculateRunRate(
                runs,
                legalBalls
            )
        };

        const chaseTarget = target === null
            ? null
            : Number(target);

        return {
            ...delivery,
            type: "ball",
            seq: Number(ball.seq),
            battingTeam: batting_team,
            scoreboard,
            target: chaseTarget,
            inningsCompleted: isInningsComplete(
                scoreboard,
                chaseTarget
            )
        };
    });
}

module.exports = {
    getMatches,
    getBalls
};