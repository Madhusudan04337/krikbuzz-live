const ASK_INTENTS = Object.freeze({
    CURRENT_SCORE: "current_score",
    WICKETS: "wickets",
    OVERS: "overs",
    RUN_RATE: "run_rate",
    EXTRAS: "extras",
    BOUNDARIES: "boundaries",
    LAST_BALL: "last_ball",
    LAST_OVER: "last_over",
    TARGET: "target",
    RUNS_REQUIRED: "runs_required",
    REQUIRED_RUN_RATE: "required_run_rate",
    BALLS_REMAINING: "balls_remaining",
    MATCH_STATUS: "match_status",
    UNSUPPORTED: "unsupported"
});

function isValidIntent(intent) {
    return Object.values(ASK_INTENTS)
        .includes(intent);
}

module.exports = {
    ASK_INTENTS,
    isValidIntent
};