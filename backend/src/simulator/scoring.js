const BALLS_PER_OVER = 6;
const MAX_OVERS = 20;
const MAX_WICKETS = 10;

function calculateOvers(legalBalls) {
    const overs = Math.floor(legalBalls / BALLS_PER_OVER);
    const balls = legalBalls % BALLS_PER_OVER;

    return `${overs}.${balls}`;
}

function calculateRunRate(runs, legalBalls) {
    if (legalBalls === 0) {
        return 0;
    }

    return Number(
        ((runs * BALLS_PER_OVER) / legalBalls).toFixed(2)
    );
}

function calculateScoreboard(balls) {
    let runs = 0;
    let wickets = 0;
    let legalBalls = 0;
    let extras = 0;

    for (const ball of balls) {
        runs += ball.batter_runs + ball.extra_runs;
        extras += ball.extra_runs;

        if (ball.is_wicket) {
            wickets++;
        }

        if (ball.is_legal) {
            legalBalls++;
        }
    }

    return {
        runs,
        wickets,
        extras,
        legalBalls,
        overs: calculateOvers(legalBalls),
        runRate: calculateRunRate(runs, legalBalls)
    };
}

function isInningsComplete(scoreboard, target = null) {
    return (
        scoreboard.wickets >= MAX_WICKETS ||
        scoreboard.legalBalls >= MAX_OVERS * BALLS_PER_OVER ||
        (target !== null && scoreboard.runs >= target)
    );
}

module.exports = {
    BALLS_PER_OVER,
    MAX_OVERS,
    MAX_WICKETS,
    calculateOvers,
    calculateRunRate,
    calculateScoreboard,
    isInningsComplete
};