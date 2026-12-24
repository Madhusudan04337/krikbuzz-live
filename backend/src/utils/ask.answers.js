const { ASK_INTENTS } = require("./ask.intents");

const {
    calculateOvers,
    calculateRunRate,
    MAX_OVERS,
    BALLS_PER_OVER
} = require("../simulator/scoring");

function formatAnswer(intent, facts, details = {}) {
    const team = facts.batting_team;

    const runs = Number(facts.runs);
    const wickets = Number(facts.wickets);
    const legalBalls = Number(facts.legal_balls);
    const extras = Number(facts.extras);

    const overs = calculateOvers(legalBalls);

    const runRate = calculateRunRate(
        runs,
        legalBalls
    );

    const target = facts.target === null
        ? null
        : Number(facts.target);

    const ballsRemaining = Math.max(
        0,
        MAX_OVERS * BALLS_PER_OVER - legalBalls
    );

    const runsRequired = target === null
        ? null
        : Math.max(0, target - runs);

    switch (intent) {
        case ASK_INTENTS.CURRENT_SCORE:
            return `${team} is ${runs}/${wickets} after ${overs} overs.`;

        case ASK_INTENTS.WICKETS:
            return `${team} has lost ${wickets} wickets in the current innings.`;

        case ASK_INTENTS.OVERS:
            return `${team} has played ${overs} overs (${legalBalls} legal deliveries).`;

        case ASK_INTENTS.RUN_RATE:
            if (legalBalls === 0) {
                return "The run rate is not available until a legal delivery has been completed.";
            }

            return `${team}'s current run rate is ${runRate.toFixed(2)} runs per over.`;

        case ASK_INTENTS.EXTRAS:
            return `${team} has received ${extras} extra runs in the current innings.`;

        case ASK_INTENTS.BOUNDARIES:
            return `${team} has scored ${facts.fours} fours and ${facts.sixes} sixes in the current innings.`;

        case ASK_INTENTS.TARGET:
            if (target === null) {
                return "The winning target is not available during the first innings.";
            }

            return `${team} is chasing a target of ${target} runs.`;

        case ASK_INTENTS.RUNS_REQUIRED:
            if (target === null) {
                return "Runs required to win cannot be calculated until the chase begins.";
            }

            return `${team} needs ${runsRequired} runs from ${ballsRemaining} remaining legal deliveries.`;

        case ASK_INTENTS.REQUIRED_RUN_RATE:
            if (target === null) {
                return "The required run rate is not available during the first innings.";
            }

            if (runsRequired === 0) {
                return `${team} has reached the target.`;
            }

            if (ballsRemaining === 0) {
                return "No legal deliveries remain.";
            }

            const requiredRate =
                (runsRequired * 6) / ballsRemaining;

            return `${team} requires ${requiredRate.toFixed(2)} runs per over to reach the target.`;

        case ASK_INTENTS.BALLS_REMAINING:
            return `${team} has ${ballsRemaining} legal deliveries remaining in the scheduled innings.`;

        case ASK_INTENTS.LAST_BALL:
            return formatLastBall(
                team,
                details.lastBall
            );

        case ASK_INTENTS.LAST_OVER:
            return formatLastOver(
                team,
                details.lastOver
            );

        case ASK_INTENTS.MATCH_STATUS:
            return `${facts.team_a} versus ${facts.team_b} is currently ${facts.match_status}. ${team} is batting in innings ${facts.current_innings}.`;

        default:
            return "I cannot answer that question using the available match data. Ask about scores, wickets, overs, boundaries, extras or the chase.";
    }
}

function formatLastBall(team, ball) {
    if (!ball) {
        return "No deliveries have been recorded in the current innings.";
    }

    const over = Number(ball.over_number) + 1;

    const batterRuns = Number(ball.batter_runs);
    const extraRuns = Number(ball.extra_runs);

    let answer =
        `In over ${over}, delivery position ${ball.ball_number}, ` +
        `${team} scored ${batterRuns} batter runs`;

    if (extraRuns > 0) {
        answer += ` and ${extraRuns} extra runs`;

        if (ball.extra_type) {
            answer += ` (${ball.extra_type.replace(/_/g, " ")})`;
        }
    }

    answer += ".";

    if (ball.is_wicket) {
        answer += " A wicket fell.";
    }

    if (!ball.is_legal) {
        answer += " This delivery did not count as a legal ball.";
    }

    return answer;
}

function formatLastOver(team, over) {
    if (!over) {
        return "No full over has been completed in the current innings.";
    }

    const overNumber =
        Number(over.over_number) + 1;

    return `${team} scored ${over.runs} runs, ` +
        `lost ${over.wickets} wickets and received ` +
        `${over.extras} extras in over ${overNumber}.`;
}

module.exports = {
    formatAnswer
};