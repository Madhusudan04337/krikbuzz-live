const { test } = require("node:test");
const assert = require("node:assert/strict");

const {
    formatAnswer
} = require("../src/utils/ask.answers");

const {
    ASK_INTENTS,
    isValidIntent
} = require("../src/utils/ask.intents");

const facts = {
    match_id: "demo",
    team_a: "India",
    team_b: "Australia",
    match_status: "live",
    current_innings: 24,
    batting_team: "Australia",
    bowling_team: "India",
    runs: "78",
    wickets: "4",
    legal_balls: "57",
    extras: "1",
    fours: "8",
    sixes: "2",
    target: "208"
};

test("Validates supported intents", () => {
    assert.equal(isValidIntent("current_score"), true);
    assert.equal(isValidIntent("unknown"), false);
});

test("Returns grounded current score", () => {
    assert.equal(
        formatAnswer(ASK_INTENTS.CURRENT_SCORE, facts),
        "Australia is 78/4 after 9.3 overs."
    );
});

test("Returns correct wicket count", () => {
    assert.match(
        formatAnswer(ASK_INTENTS.WICKETS, facts),
        /4 wickets/
    );
});

test("Returns correct overs", () => {
    assert.match(
        formatAnswer(ASK_INTENTS.OVERS, facts),
        /9\.3 overs/
    );
});

test("Calculates current run rate", () => {
    assert.match(
        formatAnswer(ASK_INTENTS.RUN_RATE, facts),
        /8\.21/
    );
});

test("Returns correct extras", () => {
    assert.match(
        formatAnswer(ASK_INTENTS.EXTRAS, facts),
        /1 extra/
    );
});

test("Returns correct boundaries", () => {
    assert.match(
        formatAnswer(ASK_INTENTS.BOUNDARIES, facts),
        /8 fours and 2 sixes/
    );
});

test("Returns correct target", () => {
    assert.match(
        formatAnswer(ASK_INTENTS.TARGET, facts),
        /208 runs/
    );
});

test("Calculates runs required", () => {
    assert.match(
        formatAnswer(ASK_INTENTS.RUNS_REQUIRED, facts),
        /130 runs from 63/
    );
});

test("Calculates required run rate", () => {
    assert.match(
        formatAnswer(
            ASK_INTENTS.REQUIRED_RUN_RATE,
            facts
        ),
        /12\.38/
    );
});

test("Calculates remaining legal balls", () => {
    assert.match(
        formatAnswer(
            ASK_INTENTS.BALLS_REMAINING,
            facts
        ),
        /63 legal deliveries/
    );
});

test("Handles first innings without target", () => {
    assert.match(
        formatAnswer(
            ASK_INTENTS.TARGET,
            { ...facts, target: null }
        ),
        /not available/
    );
});

test("Handles zero legal deliveries", () => {
    assert.match(
        formatAnswer(
            ASK_INTENTS.RUN_RATE,
            { ...facts, legal_balls: "0" }
        ),
        /not available/
    );
});

test("Handles zero remaining deliveries", () => {
    assert.equal(
        formatAnswer(
            ASK_INTENTS.REQUIRED_RUN_RATE,
            { ...facts, legal_balls: "120" }
        ),
        "No legal deliveries remain."
    );
});

test("Handles target already reached", () => {
    assert.match(
        formatAnswer(
            ASK_INTENTS.REQUIRED_RUN_RATE,
            { ...facts, runs: "208" }
        ),
        /reached the target/
    );
});

test("Refuses unsupported questions", () => {
    assert.match(
        formatAnswer(
            ASK_INTENTS.UNSUPPORTED,
            facts
        ),
        /cannot answer/
    );
});

test("Handles missing last ball", () => {
    assert.match(
        formatAnswer(ASK_INTENTS.LAST_BALL, facts),
        /No deliveries/
    );
});

test("Formats a wide delivery correctly", () => {
    const answer = formatAnswer(
        ASK_INTENTS.LAST_BALL,
        facts,
        {
            lastBall: {
                over_number: 9,
                ball_number: 3,
                batter_runs: 0,
                extra_runs: 1,
                extra_type: "wide",
                is_wicket: false,
                is_legal: false
            }
        }
    );

    assert.match(answer, /over 10/);
    assert.match(answer, /1 extra runs/);
    assert.match(answer, /wide/);
    assert.match(answer, /did not count/);
});

test("Formats last completed over", () => {
    assert.match(
        formatAnswer(
            ASK_INTENTS.LAST_OVER,
            facts,
            {
                lastOver: {
                    over_number: 8,
                    runs: "19",
                    wickets: "0",
                    extras: "1"
                }
            }
        ),
        /19 runs.*0 wickets.*1 extras.*over 9/
    );
});

test("Handles missing completed over", () => {
    assert.match(
        formatAnswer(ASK_INTENTS.LAST_OVER, facts),
        /No full over/
    );
});

test("Returns match status", () => {
    assert.match(
        formatAnswer(ASK_INTENTS.MATCH_STATUS, facts),
        /India versus Australia is currently live/
    );
});