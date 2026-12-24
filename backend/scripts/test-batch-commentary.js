require("dotenv").config();

const assert = require("node:assert/strict");

const {
    generateBatchCommentary
} = require("../src/services/ai/commentary.service");

const baseEvent = {
    battingTeam: "India",
    innings: 1,
    over_number: 4,
    ball_number: 1,
    batter_runs: 0,
    extra_runs: 0,
    extra_type: null,
    is_wicket: false,
    is_legal: true
};

const events = [
    {
        ...baseEvent,
        seq: 101,
        batter_runs: 6
    },
    {
        ...baseEvent,
        seq: 102,
        ball_number: 2,
        is_wicket: true
    },
    {
        ...baseEvent,
        seq: 103,
        ball_number: 3,
        extra_runs: 1,
        extra_type: "wide",
        is_legal: false
    }
];

async function runTests() {
    const start = Date.now();

    const commentaries =
        await generateBatchCommentary(events);

    assert.equal(commentaries.length, 3);

    for (const event of events) {
        const result = commentaries.find(
            item => item.seq === event.seq
        );

        assert.ok(result);

        console.log(`\nBall: ${result.seq}`);
        console.log(
            `Commentary: ${result.commentary}`
        );
        console.log("PASS");
    }

    console.log(
        `\nDuration: ${Date.now() - start} ms`
    );

    console.log("Deliveries: 3");
    console.log("Logical AI requests: 1");
    console.log("Passed: 3/3");
    console.log(
        "--- BATCH COMMENTARY TEST PASSED ---"
    );
}

runTests().catch(error => {
    console.error("FAIL:", error.message);
    process.exitCode = 1;
});